import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const logger = new Logger('Bootstrap');

  app.enableCors({
    origin: ['http://localhost:3000', 'http://frontend:3000'],
    credentials: true,
  });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.setGlobalPrefix('api');

  const config = new DocumentBuilder()
    .setTitle('InterviewAI API')
    .setDescription(
      `## AI-led Chat Interview Feedback System

### Overview
Candidates complete a 5-question chat interview. On submission, answers are analysed by **OpenAI GPT-4o-mini** (or a mock fallback) and scored across 3 skills:
- **Communication** — clarity, structure, expressiveness
- **Problem Solving** — analytical depth, step-by-step reasoning
- **Empathy** — team awareness, interpersonal considerations

Each score is 0–100 with a plain-language explanation returned directly to the candidate.

---

### Authentication
All protected endpoints require a **Bearer JWT token** obtained from \`POST /api/auth/login\` or \`POST /api/auth/register\`.

Click **Authorize** (top right) and paste your token to authenticate all requests in this UI.

---

### Streaming (SSE)
\`GET /api/feedback/stream/:interviewId\` streams feedback generation word-by-word via **Server-Sent Events**.

Pass the JWT token as a **query parameter**: \`?token=<jwt>\`
(EventSource API does not support custom request headers.)

Event types: \`status\` · \`skill_partial\` · \`skill_done\` · \`summary_partial\` · \`complete\` · \`error\`

---

### Caching
The following endpoints use **in-memory caching** to reduce DB load:

| Endpoint | Cache TTL |
|----------|-----------|
| \`GET /interviews/questions\` | 1 hour |
| \`GET /feedback/:id\` | 10 minutes |
| \`GET /feedback\` | 2 minutes |

---

### Rate Limiting
- **Short:** 10 requests / second per IP
- **Long:** 100 requests / minute per IP

Exceeding limits returns \`429 Too Many Requests\`.

---

### Health Check
\`GET /api/health\` — checks MongoDB connectivity and heap memory. Used by Docker Compose readiness probe.
      `,
    )
    .setVersion('2.0')
    .addBearerAuth()
    .addTag('auth', 'Register and login')
    .addTag('interviews', 'Interview questions and answer submission')
    .addTag('feedback', 'AI feedback generation and history')
    .addTag('health', 'Service health check')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  });

  const port = process.env.PORT || 3001;
  await app.listen(port);
  logger.log(`🚀 Backend running at http://localhost:${port}`);
  logger.log(`📚 Swagger docs: http://localhost:${port}/api/docs`);
  logger.log(`❤️  Health check: http://localhost:${port}/api/health`);
  logger.log(`🤖 OpenAI: ${process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'sk-your-openai-api-key-here' ? 'enabled' : 'mock mode'}`);
}

bootstrap();
