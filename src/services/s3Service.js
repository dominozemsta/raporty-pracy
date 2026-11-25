const { S3Client, PutObjectCommand, CreateBucketCommand, HeadBucketCommand, } = require('@aws-sdk/client-s3');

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

module.exports = {
    uploadBackupToS3,
};