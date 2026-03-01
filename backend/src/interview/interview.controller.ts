import { Controller, Get, Post, Body, Param, UseGuards, UseInterceptors, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { CacheInterceptor, CacheKey, CacheTTL } from '@nestjs/cache-manager';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { InterviewService } from './interview.service';
import { SubmitInterviewDto } from './interview.dto';

@ApiTags('interviews')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('interviews')
export class InterviewController {
  constructor(private interviewService: InterviewService) {}

  @Get('questions')
  @UseInterceptors(CacheInterceptor)
  @CacheKey('interview_questions')
  @CacheTTL(60 * 60) // 1 hour — questions never change
  @ApiOperation({
    summary: 'Get the 5 interview questions',
    description: 'Response is **cached for 1 hour** (in-memory). Questions are static and do not change between requests.',
  })
  @ApiResponse({ status: 200, description: 'Returns array of 5 question strings' })
  getQuestions() {
    return this.interviewService.getQuestions();
  }

  @Post('submit')
  @ApiOperation({
    summary: 'Submit interview answers',
    description: 'Saves Q&A pairs and marks interview as completed. Call `POST /feedback/generate/:id` afterwards to trigger AI analysis.',
  })
  @ApiResponse({ status: 201, description: 'Interview saved, returns interview document with _id' })
  submit(@Request() req, @Body() dto: SubmitInterviewDto) {
    return this.interviewService.submit(req.user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all interviews for the current user' })
  findAll(@Request() req) {
    return this.interviewService.findAllByUser(req.user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single interview by ID' })
  @ApiResponse({ status: 404, description: 'Interview not found' })
  findOne(@Param('id') id: string, @Request() req) {
    return this.interviewService.findOne(id, req.user.userId);
  }
}
