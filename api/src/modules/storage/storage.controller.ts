import { Controller, Post, UseInterceptors, UploadedFile, BadRequestException, Query } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';

@Controller('api/upload')
export class StorageController {
  @Post()
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file: any, @Query('folder') folder?: string) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const endpoint = process.env.R2_ENDPOINT;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

    if (!endpoint || !accessKeyId || !secretAccessKey) {
      throw new BadRequestException('Storage configuration is incomplete.');
    }

    const s3Client = new S3Client({
      region: 'auto',
      endpoint,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });

    const targetFolder = folder ? folder.trim().toLowerCase() : 'logos';
    const sanitizedFolder = targetFolder.replace(/[^a-z0-9-_]/g, '') || 'logos';
    const key = `${sanitizedFolder}/${randomUUID()}-${file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    
    try {
      await s3Client.send(
        new PutObjectCommand({
          Bucket: process.env.R2_BUCKET_NAME || 'kindred',
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
        })
      );

      const publicUrl = `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL || 'https://pub-d33c13728d81440088421e0298b11617.r2.dev'}/${key}`;
      return { url: publicUrl };
    } catch (err: any) {
      console.error('R2 upload failed:', err);
      throw new BadRequestException(`R2 upload failed: ${err.message}`);
    }
  }
}
