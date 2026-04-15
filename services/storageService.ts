import { ref, uploadBytesResumable, getDownloadURL, deleteObject, listAll, StorageReference, UploadTask, getMetadata } from 'firebase/storage';
import { storage } from '@/lib/firebase';
import { OperationType, handleFirestoreError } from '@/lib/firebase';

export interface UploadProgress {
  progress: number;
  bytesTransferred: number;
  totalBytes: number;
  state: 'running' | 'paused' | 'success' | 'error' | 'canceled';
}

export interface UploadResult {
  downloadURL: string;
  fullPath: string;
  name: string;
}

export interface FileMetadata {
  name: string;
  fullPath: string;
  contentType: string | null;
  size: number;
  updated: string;
  downloadURL: string;
}

export interface ListResult {
  items: FileMetadata[];
  prefixes: string[];
}

type ProgressCallback = (progress: UploadProgress) => void;

function generateFileName(originalName: string): string {
  const timestamp = Date.now();
  const randomStr = Math.random().toString(36).substring(2, 8);
  const ext = originalName.split('.').pop() || '';
  const baseName = originalName.substring(0, originalName.lastIndexOf('.')) || originalName;
  return `${baseName}_${timestamp}_${randomStr}.${ext}`;
}

export function uploadImage(
  file: File | Blob,
  folder: string = 'images',
  onProgress?: ProgressCallback
): UploadTask {
  const fileName = generateFileName(file instanceof File ? file.name : 'image');
  const storageRef = ref(storage, `${folder}/${fileName}`);

  const uploadTask = uploadBytesResumable(storageRef, file);

  if (onProgress) {
    uploadTask.on('state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        onProgress({
          progress,
          bytesTransferred: snapshot.bytesTransferred,
          totalBytes: snapshot.totalBytes,
          state: snapshot.state as UploadProgress['state']
        });
      }
    );
  }

  return uploadTask;
}

export function uploadVideo(
  file: File | Blob,
  folder: string = 'videos',
  onProgress?: ProgressCallback
): UploadTask {
  const fileName = generateFileName(file instanceof File ? file.name : 'video');
  const storageRef = ref(storage, `${folder}/${fileName}`);

  const uploadTask = uploadBytesResumable(storageRef, file);

  if (onProgress) {
    uploadTask.on('state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        onProgress({
          progress,
          bytesTransferred: snapshot.bytesTransferred,
          totalBytes: snapshot.totalBytes,
          state: snapshot.state as UploadProgress['state']
        });
      }
    );
  }

  return uploadTask;
}

export async function getSignedDownloadURL(fullPath: string): Promise<string> {
  try {
    const storageRef = ref(storage, fullPath);
    const url = await getDownloadURL(storageRef);
    return url;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, fullPath);
    throw error;
  }
}

export async function deleteFile(fullPath: string): Promise<void> {
  try {
    const storageRef = ref(storage, fullPath);
    await deleteObject(storageRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, fullPath);
    throw error;
  }
}

export async function listFiles(folderPath: string): Promise<ListResult> {
  try {
    const folderRef = ref(storage, folderPath);
    const result = await listAll(folderRef);

    const items: FileMetadata[] = await Promise.all(
      result.items.map(async (itemRef: StorageReference) => {
        const metadata = await getMetadata(itemRef);
        const downloadURL = await getDownloadURL(itemRef);
        return {
          name: itemRef.name,
          fullPath: itemRef.fullPath,
          contentType: metadata.contentType || null,
          size: metadata.size,
          updated: metadata.updated,
          downloadURL
        };
      })
    );

    const prefixes = result.prefixes.map((prefixRef: StorageReference) => prefixRef.fullPath);

    return { items, prefixes };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, folderPath);
    throw error;
  }
}

export async function uploadFileAndGetURL(
  file: File | Blob,
  folder: string,
  onProgress?: ProgressCallback
): Promise<UploadResult> {
  const isVideo = file instanceof File && file.type.startsWith('video/');
  const uploadTask = isVideo ? uploadVideo(file, folder, onProgress) : uploadImage(file, folder, onProgress);

  return new Promise((resolve, reject) => {
    uploadTask.then(async (snapshot) => {
      const downloadURL = await getDownloadURL(snapshot.ref);
      resolve({
        downloadURL,
        fullPath: snapshot.ref.fullPath,
        name: snapshot.ref.name
      });
    }).catch(reject);
  });
}
