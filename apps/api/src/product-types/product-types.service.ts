import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { slugify } from '../common/utils/slug.util';
import { CreateProductTypeDto, UpdateProductTypeDto } from './dto/product-type.dto';

@Injectable()
export class ProductTypesService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.productType.findMany({
      where: { deletedAt: null, active: true },
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            watches: { where: { deletedAt: null, stock: { gt: 0 } } },
          },
        },
      },
    });
  }

  async create(dto: CreateProductTypeDto) {
    const name = dto.name.trim();
    return this.prisma.productType.create({
      data: {
        name,
        slug: await this.uniqueSlug(slugify(name)),
        isWatch: dto.isWatch ?? false,
        packagingCostCop: dto.packagingCostCop ?? 0,
        applyPackagingLocal: dto.applyPackagingLocal ?? true,
        applyPackagingWeb: dto.applyPackagingWeb ?? true,
      },
    });
  }

  async update(id: string, dto: UpdateProductTypeDto) {
    await this.ensureActive(id);
    const name = dto.name?.trim();
    return this.prisma.productType.update({
      where: { id },
      data: {
        name,
        slug: name ? await this.uniqueSlug(slugify(name), id) : undefined,
        isWatch: dto.isWatch,
        packagingCostCop: dto.packagingCostCop,
        applyPackagingLocal: dto.applyPackagingLocal,
        applyPackagingWeb: dto.applyPackagingWeb,
        active: dto.active,
      },
    });
  }

  async remove(id: string) {
    const current = await this.ensureActive(id);
    const activeCount = await this.prisma.productType.count({
      where: { deletedAt: null, active: true },
    });
    if (activeCount <= 1) {
      throw new BadRequestException('No se puede eliminar el único tipo de producto activo.');
    }
    const withStock = await this.prisma.watch.count({
      where: { productTypeId: current.id, deletedAt: null, stock: { gt: 0 } },
    });
    if (withStock > 0) {
      throw new BadRequestException(
        'No se puede eliminar: hay productos con stock. Reasígnalos a otro tipo antes de desactivar este.',
      );
    }
    return this.prisma.productType.update({
      where: { id },
      data: { active: false, deletedAt: new Date() },
    });
  }

  private async ensureActive(id: string) {
    const row = await this.prisma.productType.findFirst({
      where: { id, deletedAt: null },
    });
    if (!row) throw new NotFoundException('Tipo de producto no encontrado');
    return row;
  }

  private async uniqueSlug(base: string, ignoreId?: string) {
    let slug = base || 'tipo';
    let n = 2;
    while (
      await this.prisma.productType.findFirst({
        where: { slug, ...(ignoreId ? { NOT: { id: ignoreId } } : {}) },
      })
    ) {
      slug = `${base}-${n}`;
      n += 1;
    }
    return slug;
  }
}
