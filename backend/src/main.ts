import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'

async function bootstrap() {
  const port = Number(process.env.PORT ?? 4000)
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] })
  await app.listen(port)
  console.log(`클리닉보드 API: http://localhost:${port}`)
}

bootstrap()
