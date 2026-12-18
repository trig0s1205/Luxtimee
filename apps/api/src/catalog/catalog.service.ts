import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { findWatchIdsByFlexibleSkuSearch } from '../common/utils/sku-search.util';
import { buildWatchTextSearchOr } from '../common/utils/watch-text-search.util';
import { CatalogQueryDto } from './dto/catalog-query.dto';
import { DRAFT_WATCH_MODEL } from '../watches/utils/watch-pending.util';
import {
  COUNTABLE_ORDER_STATUSES,
  orderBestSellerIds,
  pickInStock,
  popularityKey,
  type WatchSaleAggregate,
} from './best-seller-rank';

@Injectable()
export class CatalogService {
  private readonly logger = new Logger(CatalogService.name);
  private readonly bestSellerCache = new Map<number, { at: number; rows: WatchSaleAggregate[] }>();
  private readonly bestSellerTtlMs = 10 * 60 * 1000;

  constructor(private prisma: PrismaService) {}

  private normalizeMediaUrl(url?: string | null) {
    if (!url) return null;
    if (url.startsWith('/uploads')) return url;
    try {
      const parsed = new URL(url);
      if (parsed.pathname.startsWith('/uploads')) return parsed.pathname;
    } catch {
      return url;
    }
    return url;
  }

  private mapPublicWatch(watch: Record<string, unknown>) {
    const {
      cost: _cost,
      profitPercent: _profitPercent,
      wholesalePrice: _wholesalePrice,
      imageNeedsReview: _imageNeedsReview,
      videoUrl: _videoUrl,
      ...rest
    } = watch;

    const primaryImageUrl = this.normalizeMediaUrl(
      rest.primaryImageUrl as string | null,
    );
    const secondaryImageUrl = this.normalizeMediaUrl(
      rest.secondaryImageUrl as string | null,
    );
    const images = Array.isArray(rest.images)
      ? (rest.images as string[])
          .map((item) => this.normalizeMediaUrl(item))
          .filter((item): item is string => !!item)
      : [];

    const frontImageUrl =
      this.normalizeMediaUrl(rest.frontImageUrl as string | null) ??
      primaryImageUrl ??
      images[0] ??
      null;

    const backImageUrl =
      this.normalizeMediaUrl(rest.backImageUrl as string | null) ??
      secondaryImageUrl ??
      images[1] ??
      null;

    return {
      ...rest,
      primaryImageUrl,
      secondaryImageUrl,
      images,
      frontImageUrl,
      backImageUrl,
    };
  }

  private mapWholesaleWatch(watch: Record<string, unknown>) {
    const mapped = this.mapPublicWatch(watch);
    return {
      ...mapped,
      wholesalePrice: watch.wholesalePrice,
    };
  }

  private clean(value?: string) {
    const trimmed = value?.trim();
    if (!trimmed || trimmed.toLowerCase() === 'all') return undefined;
    return trimmed;
  }

  private publicCatalogWhere(): Prisma.WatchWhereInput {
    return {
      isActive: true,
      isPublished: true,
      deletedAt: null,
      stock: { gt: 0 },
      NOT: { model: DRAFT_WATCH_MODEL },
      AND: [
        {
          OR: [
            {
              categoryId: { not: null },
              gender: { not: null },
              retailPrice: { gt: 0 },
              wholesalePrice: { gt: 0 },
              AND: [
                { NOT: { gender: '' } },
                { description: { not: null } },
                { NOT: { description: '' } },
                {
                  OR: [
                    { primaryImageUrl: { not: null } },
                    { frontImageUrl: { not: null } },
                  ],
                },
                {
                  OR: [
                    { secondaryImageUrl: { not: null } },
                    { backImageUrl: { not: null } },
                  ],
                },
                {
                  OR: [
                    { mechanismId: { not: null } },
                    { movementType: { not: '' } },
                  ],
                },
              ],
            },
            {
              productType: { isWatch: false, deletedAt: null, active: true },
              retailPrice: { gt: 0 },
              OR: [
                { primaryImageUrl: { not: null } },
                { frontImageUrl: { not: null } },
                { images: { isEmpty: false } },
              ],
            },
          ],
        },
      ],
    };
  }

  private async buildWhere(
    query: CatalogQueryDto,
  ): Promise<Prisma.WatchWhereInput> {
    const where: Prisma.WatchWhereInput = this.publicCatalogWhere();

    const productTypeId = this.clean(query.productTypeId);
    if (productTypeId) where.productTypeId = productTypeId;

    const brand = this.clean(query.brand);
    if (brand) {
      where.brand = { slug: { equals: brand, mode: 'insensitive' } };
    }

    const movement = this.clean(query.movement);
    if (movement) {
      where.movementType = { equals: movement, mode: 'insensitive' };
    }

    const gender = this.clean(query.gender);
    if (gender) {
      where.gender = { equals: gender, mode: 'insensitive' };
    }

    const category = this.clean(query.category);
    if (category) {
      where.category = { slug: { equals: category, mode: 'insensitive' } };
    }

    const available = this.clean(query.available);
    if (available === 'true') {
      where.stock = { gt: 0 };
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.retailPrice = {
        gt: 0,
        ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
        ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
      };
    }

    const search = query.search?.trim();
    if (search) {
      const skuIds = await findWatchIdsByFlexibleSkuSearch(
        this.prisma,
        search,
        { catalogOnly: true },
      );
      where.OR = buildWatchTextSearchOr(search, skuIds);
    }

    return where;
  }

  private buildOrderBy(sort?: string): Prisma.WatchOrderByWithRelationInput {
    switch (sort) {
      case 'oldest':
        return { createdAt: 'asc' };
      case 'price_asc':
        return { retailPrice: 'asc' };
      case 'price_desc':
        return { retailPrice: 'desc' };
      case 'newest':
      default:
        return { createdAt: 'desc' };
    }
  }

  async list(query: CatalogQueryDto) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(200, Math.max(1, query.limit ?? 12));
    const skip = (page - 1) * limit;
    const where = await this.buildWhere(query);
    const orderBy = this.buildOrderBy(query.sort);

    this.logger.debug(`[catalog:list] query=${JSON.stringify(query)}`);
    this.logger.debug(
      `[catalog:list] where=${JSON.stringify(where)} orderBy=${JSON.stringify(orderBy)}`,
    );

    const [data, total] = await Promise.all([
      this.prisma.watch.findMany({
        where,
        include: {
          brand: true,
          productType: true,
          category: true,
          mechanism: true,
          warrantyTemplate: true,
          careTemplate: true,
        },
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.watch.count({ where }),
    ]);

    this.logger.debug(`[catalog:list] results=${data.length} total=${total}`);

    return {
      data: data.map((w) => this.mapPublicWatch(w)),
      total,
      page,
      limit,
    };
  }

  async listPublicSitemap() {
    const rows = await this.prisma.watch.findMany({
      where: this.publicCatalogWhere(),
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    });

    return {
      data: rows
        .map((row) => ({
          slug: row.slug.trim(),
          updatedAt: row.updatedAt.toISOString(),
        }))
        .filter((row) => row.slug.length > 0),
    };
  }

  async findBySlug(slug: string) {
    const watch = await this.prisma.watch.findFirst({
      where: {
        slug,
        ...this.publicCatalogWhere(),
      },
      include: {
        brand: true,
        productType: true,
        category: true,
        mechanism: true,
        warrantyTemplate: true,
        careTemplate: true,
      },
    });

    if (!watch) throw new NotFoundException('Producto no encontrado');
    return this.mapPublicWatch(watch);
  }

  /** Relacionados para ficha/popup: máx. 8, stock > 0, misma marca → categoría → resto. */
  async findRelatedBySlug(slug: string, limit = 8) {
    const safeLimit = Math.min(8, Math.max(1, limit));
    const current = await this.prisma.watch.findFirst({
      where: { slug, deletedAt: null },
      select: { id: true, brandId: true, categoryId: true },
    });
    if (!current) throw new NotFoundException('Producto no encontrado');

    const baseWhere: Prisma.WatchWhereInput = {
      ...this.publicCatalogWhere(),
      id: { not: current.id },
    };
    const cardInclude = {
      brand: true,
      category: true,
    } as const;

    const byBrand = await this.prisma.watch.findMany({
      where: { ...baseWhere, brandId: current.brandId },
      include: cardInclude,
      orderBy: { createdAt: 'desc' },
      take: safeLimit,
    });

    const selected = [...byBrand];
    const selectedIds = new Set(selected.map((w) => w.id));

    if (selected.length < safeLimit && current.categoryId) {
      const byCategory = await this.prisma.watch.findMany({
        where: {
          ...baseWhere,
          categoryId: current.categoryId,
          id: { notIn: [...selectedIds, current.id] },
        },
        include: cardInclude,
        orderBy: { createdAt: 'desc' },
        take: safeLimit - selected.length,
      });
      for (const watch of byCategory) {
        selected.push(watch);
        selectedIds.add(watch.id);
      }
    }

    if (selected.length < safeLimit) {
      const fillers = await this.prisma.watch.findMany({
        where: {
          ...baseWhere,
          id: { notIn: [...selectedIds, current.id] },
        },
        include: cardInclude,
        orderBy: { createdAt: 'desc' },
        take: safeLimit - selected.length,
      });
      selected.push(...fillers);
    }

    return selected.map((w) => this.mapPublicWatch(w));
  }

  async findBestSellers(limit = 6) {
    const items = await this.prisma.orderItem.findMany({
      where: {
        order: { status: { in: ['PAGADO', 'ENVIADO', 'ENTREGADO'] } },
      },
      select: { watchId: true, quantity: true },
    });
    const totals = new Map<string, number>();
    for (const item of items) {
      totals.set(item.watchId, (totals.get(item.watchId) ?? 0) + item.quantity);
    }
    const ids = [...totals.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([id]) => id);
    if (!ids.length) return [];
    const watches = await this.prisma.watch.findMany({
      where: {
        id: { in: ids },
        ...this.publicCatalogWhere(),
      },
      include: {
        brand: true,
        category: true,
        warrantyTemplate: true,
        careTemplate: true,
      },
    });
    return ids
      .map((id) => watches.find((w) => w.id === id))
      .filter((w): w is NonNullable<typeof w> => !!w)
      .map((w) => this.mapPublicWatch(w));
  }

  async findNewArrivals(limit = 8) {
    const watches = await this.prisma.watch.findMany({
      where: this.publicCatalogWhere(),
      include: { brand: true, category: true },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return watches.map((w) => this.mapPublicWatch(w));
  }

  async listWholesale(query: CatalogQueryDto) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(200, Math.max(1, query.limit ?? 12));
    const skip = (page - 1) * limit;
    const where = await this.buildWhere(query);
    if (query.sort === 'best_sellers') {
      return this.listWholesaleByPopularity(where, page, limit, skip);
    }
    const orderBy = this.buildOrderBy(query.sort);

    const [data, total] = await Promise.all([
      this.prisma.watch.findMany({
        where,
        include: {
          brand: true,
          productType: true,
          category: true,
          warrantyTemplate: true,
          careTemplate: true,
        },
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.watch.count({ where }),
    ]);

    return {
      data: data.map((w) => this.mapWholesaleWatch(w)),
      total,
      page,
      limit,
    };
  }

  async findWholesaleBySlug(slug: string) {
    const watch = await this.prisma.watch.findFirst({
      where: {
        slug,
        ...this.publicCatalogWhere(),
      },
      include: {
        brand: true,
        category: true,
        warrantyTemplate: true,
        careTemplate: true,
      },
    });

    if (!watch) throw new NotFoundException('Producto no encontrado');
    return this.mapWholesaleWatch(watch);
  }

  async findWholesaleBestSellers(days = 90, limit = 24) {
    const safeDays = Math.min(365, Math.max(1, days || 90));
    const safeLimit = Math.min(48, Math.max(1, limit || 24));
    const ranked = orderBestSellerIds(await this.loadBestSellerAggregates(safeDays));
    if (!ranked.length) return [];
    const watches = await this.prisma.watch.findMany({
      where: {
        id: { in: ranked },
        ...this.publicCatalogWhere(),
      },
      include: {
        brand: true,
        category: true,
        warrantyTemplate: true,
        careTemplate: true,
      },
    });
    const stockById = new Map(watches.map((watch) => [watch.id, watch.stock]));
    const ids = pickInStock(ranked, stockById, safeLimit);
    const byId = new Map(watches.map((watch) => [watch.id, watch]));
    return ids.flatMap((id, index) => {
      const watch = byId.get(id);
      if (!watch) return [];
      const rank = index + 1;
      return [{
        ...this.mapWholesaleWatch(watch),
        rank,
        popularity: popularityKey(rank),
      }];
    });
  }

  private async listWholesaleByPopularity(
    where: Prisma.WatchWhereInput,
    page: number,
    limit: number,
    skip: number,
  ) {
    const [matches, ranked] = await Promise.all([
      this.prisma.watch.findMany({
        where,
        select: { id: true, createdAt: true },
      }),
      this.loadBestSellerAggregates(90),
    ]);
    const order = orderBestSellerIds(ranked);
    const rankIndex = new Map(order.map((id, index) => [id, index]));
    matches.sort((a, b) => {
      const left = rankIndex.get(a.id) ?? Number.MAX_SAFE_INTEGER;
      const right = rankIndex.get(b.id) ?? Number.MAX_SAFE_INTEGER;
      if (left !== right) return left - right;
      return b.createdAt.getTime() - a.createdAt.getTime();
    });
    const pageIds = matches.slice(skip, skip + limit).map((row) => row.id);
    const watches = pageIds.length
      ? await this.prisma.watch.findMany({
          where: { id: { in: pageIds } },
          include: {
            brand: true,
            category: true,
            warrantyTemplate: true,
            careTemplate: true,
          },
        })
      : [];
    const byId = new Map(watches.map((watch) => [watch.id, watch]));
    return {
      data: pageIds
        .map((id) => byId.get(id))
        .filter((watch): watch is NonNullable<typeof watch> => !!watch)
        .map((watch) => this.mapWholesaleWatch(watch)),
      total: matches.length,
      page,
      limit,
    };
  }

  private async loadBestSellerAggregates(days: number) {
    const cached = this.bestSellerCache.get(days);
    if (cached && Date.now() - cached.at < this.bestSellerTtlMs) return cached.rows;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const rows = await this.prisma.$queryRaw<WatchSaleAggregate[]>(Prisma.sql`
      SELECT
        oi."watchId" AS "watchId",
        COALESCE(SUM(oi.quantity) FILTER (
          WHERE COALESCE(o."paidAt", o."deliveredAt", o."createdAt") >= ${since}
        ), 0)::int AS "unitsWindow",
        COALESCE(COUNT(DISTINCT o.id) FILTER (
          WHERE COALESCE(o."paidAt", o."deliveredAt", o."createdAt") >= ${since}
        ), 0)::int AS "ordersWindow",
        MAX(COALESCE(o."paidAt", o."deliveredAt", o."createdAt")) FILTER (
          WHERE COALESCE(o."paidAt", o."deliveredAt", o."createdAt") >= ${since}
        ) AS "lastWindow",
        COALESCE(SUM(oi.quantity), 0)::int AS "unitsAll",
        COUNT(DISTINCT o.id)::int AS "ordersAll",
        MAX(COALESCE(o."paidAt", o."deliveredAt", o."createdAt")) AS "lastAll"
      FROM "OrderItem" oi
      INNER JOIN "Order" o ON o.id = oi."orderId"
      LEFT JOIN "SaleReceipt" sr ON sr."orderId" = o.id
      WHERE o.stage = 'ORDER'
        AND o.status::text IN (${Prisma.join(COUNTABLE_ORDER_STATUSES)})
        AND o."canceledAt" IS NULL
        AND sr."voidedAt" IS NULL
        AND oi.quantity > 0
      GROUP BY oi."watchId"
    `);
    const normalized = rows.map((row) => ({
      ...row,
      unitsWindow: Number(row.unitsWindow),
      ordersWindow: Number(row.ordersWindow),
      unitsAll: Number(row.unitsAll),
      ordersAll: Number(row.ordersAll),
      lastWindow: row.lastWindow ? new Date(row.lastWindow) : null,
      lastAll: row.lastAll ? new Date(row.lastAll) : null,
    }));
    this.bestSellerCache.set(days, { at: Date.now(), rows: normalized });
    return normalized;
  }
}
