import { Controller, Get, Post, Param, UseGuards, UseInterceptors, Request, Sse, MessageEvent } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { CacheInterceptor, CacheKey, CacheTTL } from '@nestjs/cache-manager';
import { Observable } from 'rxjs';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { FeedbackService } from './feedback.service';

@ApiTags('feedback')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('feedback')
export class FeedbackController {
  constructor(private feedbackService: FeedbackService) {}

  @Post('generate/:interviewId')
  @ApiOperation({
    summary: 'Generate AI feedback for a completed interview',
    description: 'Calls OpenAI GPT-4o-mini (or mock fallback) to score Communication, Problem Solving, and Empathy. Returns the full feedback object. Use `GET /feedback/stream/:interviewId` for word-by-word SSE streaming.',
  })
  @ApiResponse({ status: 201, description: 'Feedback generated and saved' })
  @ApiResponse({ status: 404, description: 'Completed interview not found' })
  generate(@Param('interviewId') interviewId: string, @Request() req) {
    return this.feedbackService.generateFeedback(interviewId, req.user.userId);
  }

  @Sse('stream/:interviewId')
  @ApiOperation({
    summary: 'Stream feedback generation via SSE (word-by-word)',
    description: `Streams AI feedback generation in real time using Server-Sent Events.

**Auth:** Pass JWT as query param \`?token=<jwt>\` — EventSource does not support Authorization headers.

**Event types streamed:**
- \`status\` — progress message (e.g. "Evaluating Communication...")
- \`skill_partial\` — growing text of skill explanation
- \`skill_done\` — final skill score + explanation
- \`summary_partial\` — growing overall summary text
- \`complete\` — full feedback object saved to DB
- \`error\` — something went wrong`,
  })
  @ApiQuery({ name: 'token', required: true, description: 'JWT token (required for SSE)' })
  streamFeedback(@Param('interviewId') interviewId: string, @Request() req): Observable<MessageEvent> {
    return this.feedbackService.streamFeedback(interviewId, req.user.userId);
  }

  @Get(':interviewId')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(60 * 10) // 10 minutes — feedback is immutable once generated
  @ApiOperation({
    summary: 'Get saved feedback for an interview',
    description: 'Response is **cached for 10 minutes** per interviewId. Feedback is immutable once generated.',
  })
  @ApiResponse({ status: 404, description: 'Feedback not found — generate it first' })
  get(@Param('interviewId') interviewId: string, @Request() req) {
    return this.feedbackService.getFeedback(interviewId, req.user.userId);
  }

  @Get()
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(60 * 2) // 2 minutes — history list refreshes more often
  @ApiOperation({
    summary: 'Get all feedback history for the current user',
    description: 'Response is **cached for 2 minutes**. Cache refreshes automatically after new feedback is generated.',
  })
  getAll(@Request() req) {
    return this.feedbackService.getAllFeedbackByUser(req.user.userId);
  }
}
