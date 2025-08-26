import { SetMetadata } from '@nestjs/common';

export const PLATFORM_KEY = 'platformRequired';
export type PlatformRequirement = 'SUPERUSER';
export const Platform = (role: PlatformRequirement) => SetMetadata(PLATFORM_KEY, role);
