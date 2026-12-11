import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto, ProductType } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

interface Variants {
  productType: ProductType;
  availableSizes: string[] | null;
  availableModels: string[] | null;
  availableColors: string[] | null;
  requiresFootSize: boolean;
  availableFootSizes: string[] | null;
}

const asList = (value: unknown): string[] | null =>
  Array.isArray(value) && value.length > 0 ? (value as string[]) : null;

/** Prisma needs DbNull (not plain null) to clear a nullable Json column. */
const json = (value: string[] | null) => value ?? Prisma.DbNull;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.product.findMany({ orderBy: { id: 'desc' } });
  }

  async findOne(id: number) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException(`Product with ID ${id} not found`);
    return product;
  }

  /**
   * Validate the variant options and drop the ones that don't apply to the product type
   * (e.g. switching CLOTHING -> GENERIC clears the sizes).
   */
  private normalizeVariants(v: Variants): Variants {
    const sizes = v.productType === 'CLOTHING' ? v.availableSizes : null;
    const models = v.productType === 'PHONE_CASE' ? v.availableModels : null;
    const footSizes = v.requiresFootSize ? v.availableFootSizes : null;

    if (v.productType === 'CLOTHING' && !sizes) {
      throw new BadRequestException('At least one size must be selected for CLOTHING products');
    }
    if (v.productType === 'PHONE_CASE' && !models) {
      throw new BadRequestException('At least one iPhone model must be selected for PHONE_CASE products');
    }
    if (v.requiresFootSize && !footSizes) {
      throw new BadRequestException('At least one foot size must be selected when foot size is required');
    }

    return { ...v, availableSizes: sizes, availableModels: models, availableFootSizes: footSizes };
  }

  create(dto: CreateProductDto) {
    const variants = this.normalizeVariants({
      productType: dto.productType ?? 'GENERIC',
      availableSizes: asList(dto.availableSizes),
      availableModels: asList(dto.availableModels),
      availableColors: asList(dto.availableColors),
      requiresFootSize: dto.requiresFootSize ?? false,
      availableFootSizes: asList(dto.availableFootSizes),
    });

    return this.prisma.product.create({
      data: {
        name: dto.name,
        description: dto.description?.trim() || null,
        price: dto.price,
        images: dto.images,
        productType: variants.productType,
        requiresFootSize: variants.requiresFootSize,
        availableSizes: json(variants.availableSizes),
        availableModels: json(variants.availableModels),
        availableColors: json(variants.availableColors),
        availableFootSizes: json(variants.availableFootSizes),
      },
    });
  }

  async update(id: number, dto: UpdateProductDto) {
    const product = await this.findOne(id);
    const pick = <K extends keyof Variants>(key: K, current: unknown) =>
      dto[key] !== undefined ? dto[key] : current;

    // The admin form sends the full variant set whenever it edits a product; when it omits a
    // field for the *current* type we keep the stored value.
    const variants = this.normalizeVariants({
      productType: (dto.productType ?? product.productType) as ProductType,
      availableSizes: asList(pick('availableSizes', product.availableSizes)),
      availableModels: asList(pick('availableModels', product.availableModels)),
      availableColors: asList(pick('availableColors', product.availableColors)),
      requiresFootSize: (dto.requiresFootSize ?? product.requiresFootSize) as boolean,
      availableFootSizes: asList(pick('availableFootSizes', product.availableFootSizes)),
    });

    return this.prisma.product.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description.trim() || null }),
        ...(dto.price !== undefined && { price: dto.price }),
        ...(dto.images !== undefined && { images: dto.images }),
        productType: variants.productType,
        requiresFootSize: variants.requiresFootSize,
        availableSizes: json(variants.availableSizes),
        availableModels: json(variants.availableModels),
        availableColors: json(variants.availableColors),
        availableFootSizes: json(variants.availableFootSizes),
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.product.delete({ where: { id } });
  }
}
