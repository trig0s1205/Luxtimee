import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Public, Roles, Audit } from '../common/decorators/metadata.decorators';
import { RolesGuard } from '../common/guards/roles.guard';
import { ProductTypesService } from './product-types.service';
import { CreateProductTypeDto, UpdateProductTypeDto } from './dto/product-type.dto';

@Controller({ path: 'product-types', version: '1' })
export class ProductTypesController {
  constructor(private productTypes: ProductTypesService) {}

  @Public()
  @Get()
  findAll() {
    return this.productTypes.findAll();
  }

  @Post()
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @UseGuards(RolesGuard)
  @Audit('CREATE', 'ProductType')
  create(@Body() dto: CreateProductTypeDto) {
    return this.productTypes.create(dto);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @UseGuards(RolesGuard)
  @Audit('UPDATE', 'ProductType')
  update(@Param('id') id: string, @Body() dto: UpdateProductTypeDto) {
    return this.productTypes.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @UseGuards(RolesGuard)
  @Audit('DELETE', 'ProductType')
  remove(@Param('id') id: string) {
    return this.productTypes.remove(id);
  }
}
