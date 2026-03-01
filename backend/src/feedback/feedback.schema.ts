import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type FeedbackDocument = Feedback & Document;

export interface SkillScore {
  skill: string;
  score: number;
  explanation: string;
}

@Schema({ timestamps: true })
export class Feedback {
  @Prop({ type: Types.ObjectId, ref: 'Interview', required: true, unique: true })
  interviewId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({
    type: [{ skill: String, score: Number, explanation: String }],
    default: [],
  })
  scores: SkillScore[];

  @Prop()
  overallSummary: string;
}

export const FeedbackSchema = SchemaFactory.createForClass(Feedback);
