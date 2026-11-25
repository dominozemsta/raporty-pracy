const { S3Client, PutObjectCommand, CreateBucketCommand, HeadBucketCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const fs = require('fs');

const S3_ENDPOINT = process.env.S3_ENDPOINT;
const S3_REGION = process.env.S3_REGION || 'eu-central-1';
const S3_BUCKET = process.env.S3_BUCKET || 'raport-pracy-backups';

const s3Client = S3_ENDPOINT
    ? new S3Client({
        region: S3_REGION,
        endpoint: S3_ENDPOINT,
        forcePathStyle: true,
        credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'test',
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
        },
      })
    : null;

async function ensureBucketExists() {
    if (!s3Client) return false;
    try {
        await s3Client.send(new HeadBucketCommand({ Bucket: S3_BUCKET }));
        return true;
    } catch (err) {
        if (err.$metadata?.httpStatusCode === 404 || err.name === 'NotFound') {
            await s3Client.send(new CreateBucketCommand({ Bucket: S3_BUCKET }));
            return true;
        }
        throw err;
    }
}

async function uploadBackupToS3(filename, csvContent) {
    if (!s3Client) return;
    try {
        await ensureBucketExists();
        await s3Client.send(
            new PutObjectCommand({
                Bucket: S3_BUCKET,
                Key: `backups/${filename}`,
                Body: Buffer.from(csvContent, 'utf-8'),
                ContentType: 'text/csv; charset=utf-8',
            })
        );
    } catch (err) {
        console.error('[s3Service] Failed to upload backup to S3:', err.message);
    }
}

async function uploadImageToS3(filename, filePath, mimeType) {
    if (!s3Client || !filename || !fs.existsSync(filePath)) return;
    try {
        await ensureBucketExists();
        const fileBuffer = fs.readFileSync(filePath);
        await s3Client.send(
            new PutObjectCommand({
                Bucket: S3_BUCKET,
                Key: `uploads/${filename}`,
                Body: fileBuffer,
                ContentType: mimeType || 'application/octet-stream',
            })
        );
    } catch (err) {
        console.error('[s3Service] Failed to upload image to S3:', err.message);
    }
}

async function restoreImageFromS3(filename, targetFilePath) {
    if (!s3Client || !filename) return false;
    try {
        const response = await s3Client.send(
            new GetObjectCommand({
                Bucket: S3_BUCKET,
                Key: `uploads/${filename}`,
            })
        );
        const chunks = [];
        for await (const chunk of response.Body) {
            chunks.push(chunk);
        }
        fs.writeFileSync(targetFilePath, Buffer.concat(chunks));
        return true;
    } catch (err) {
        console.error('[s3Service] Failed to restore image from S3:', err.message);
        return false;
    }
}

async function deleteImageFromS3(filename) {
    if (!s3Client || !filename) return;
    try {
        await s3Client.send(
            new DeleteObjectCommand({
                Bucket: S3_BUCKET,
                Key: `uploads/${filename}`,
            })
        );
    } catch (err) {
        console.error('[s3Service] Failed to delete image from S3', err.message);
    }
}

module.exports = {
    uploadBackupToS3,
    uploadImageToS3,
    restoreImageFromS3,
    deleteImageFromS3,
};