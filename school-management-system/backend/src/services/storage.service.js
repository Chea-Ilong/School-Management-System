import crypto from 'crypto';
import { env } from '../config/env.js';
import { supabaseAdmin } from '../config/supabaseClient.js';
import { uploadedFileModel } from '../models/uploadedFile.model.js';

const bucketByEntityType = {
  material: env.storageMaterialsBucket,
  submission: env.storageSubmissionsBucket
};

const ensuredBuckets = new Map();

const sanitizeFileName = (value) =>
  String(value || 'file')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();

const createStoragePath = (entityType, entityId, fileName) => {
  const token = crypto.randomBytes(6).toString('hex');
  return `${entityType}/${entityId}/${Date.now()}-${token}-${sanitizeFileName(fileName)}`;
};

const ensureBucket = async (bucketName) => {
  if (ensuredBuckets.has(bucketName)) {
    return ensuredBuckets.get(bucketName);
  }

  const promise = (async () => {
    const { data: buckets, error: listError } = await supabaseAdmin.storage.listBuckets();
    if (listError) throw listError;

    const existing = buckets.find((bucket) => bucket.name === bucketName);
    if (!existing) {
      const { error: createError } = await supabaseAdmin.storage.createBucket(bucketName, {
        public: false
      });
      if (createError && !String(createError.message || '').toLowerCase().includes('already exists')) {
        throw createError;
      }
    }
  })();

  ensuredBuckets.set(bucketName, promise);
  return promise;
};

const withSignedUrl = async (row) => {
  const { data, error } = await supabaseAdmin.storage.from(row.bucket_name).createSignedUrl(row.storage_path, 60 * 60);

  return {
    ...row,
    signed_url: error ? null : data?.signedUrl || null
  };
};

export const storageService = {
  async uploadFiles(entityType, entityId, files, appUserId) {
    if (!files?.length) return [];

    const bucketName = bucketByEntityType[entityType];
    await ensureBucket(bucketName);

    const created = [];

    for (const file of files) {
      const storagePath = createStoragePath(entityType, entityId, file.originalname);
      const { error: uploadError } = await supabaseAdmin.storage
        .from(bucketName)
        .upload(storagePath, file.buffer, { contentType: file.mimetype, upsert: false });

      if (uploadError) {
        throw uploadError;
      }

      const metadata = await uploadedFileModel.create({
        entity_type: entityType,
        entity_id: entityId,
        bucket_name: bucketName,
        storage_path: storagePath,
        original_name: file.originalname,
        mime_type: file.mimetype || null,
        file_size: file.size || null,
        uploaded_by_user_id: appUserId
      });

      created.push(metadata);
    }

    return Promise.all(created.map((row) => withSignedUrl(row)));
  },

  async listFilesByEntity(entityType, entityIds) {
    const rows = await uploadedFileModel.getByEntityIds(entityType, entityIds);
    const signedRows = await Promise.all(rows.map((row) => withSignedUrl(row)));

    return signedRows.reduce((result, row) => {
      const existing = result.get(row.entity_id) || [];
      existing.push(row);
      result.set(row.entity_id, existing);
      return result;
    }, new Map());
  },

  async deleteFilesByEntity(entityType, entityId) {
    const rows = await uploadedFileModel.getByEntity(entityType, entityId);
    if (!rows.length) return;

    const filesByBucket = rows.reduce((result, row) => {
      const existing = result.get(row.bucket_name) || [];
      existing.push(row);
      result.set(row.bucket_name, existing);
      return result;
    }, new Map());

    for (const [bucketName, bucketRows] of filesByBucket.entries()) {
      await ensureBucket(bucketName);
      const storagePaths = bucketRows.map((row) => row.storage_path);
      const { error } = await supabaseAdmin.storage.from(bucketName).remove(storagePaths);
      if (error) throw error;
    }

    for (const row of rows) {
      await uploadedFileModel.remove(row.id);
    }
  }
};
