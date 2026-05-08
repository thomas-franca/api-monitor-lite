import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { isValidMonitorUrl } from '../../common/utils/url';

@ValidatorConstraint({ name: 'MonitorUrl', async: false })
export class MonitorUrlConstraint implements ValidatorConstraintInterface {
  validate(value: string) {
    return typeof value === 'string' && isValidMonitorUrl(value);
  }

  defaultMessage() {
    return 'url must be a valid http or https URL';
  }
}

export class CreateMonitorDto {
  @IsString()
  name: string;

  @Validate(MonitorUrlConstraint)
  url: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(599)
  expectedStatusCode?: number = 200;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1440)
  intervalMinutes?: number = 5;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(60)
  timeoutSeconds?: number = 10;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}
