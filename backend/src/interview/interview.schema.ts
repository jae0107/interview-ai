import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type InterviewDocument = Interview & Document;

export interface QA {
  question: string;
  answer: string;
  order: number;
}

@Schema({ timestamps: true })
export class Interview {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ type: [{ question: String, answer: String, order: Number }], default: [] })
  qa: QA[];

  @Prop({ enum: ['in_progress', 'completed'], default: 'in_progress' })
  status: string;
}

export const InterviewSchema = SchemaFactory.createForClass(Interview);
