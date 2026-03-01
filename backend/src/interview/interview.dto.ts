import { IsString, IsArray, ValidateNested, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class QADto {
  @ApiProperty()
  @IsString()
  question: string;

  @ApiProperty()
  @IsString()
  answer: string;

  @ApiProperty()
  @IsNumber()
  order: number;
}

export class SubmitInterviewDto {
  @ApiProperty({ type: [QADto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QADto)
  qa: QADto[];
}
