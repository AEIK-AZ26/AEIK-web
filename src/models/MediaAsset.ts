import mongoose, { Schema, Model } from 'mongoose';

/**
 * Menecer panelindən yüklənən şəkillər üçün daxili saxlama.
 * IMGBB_API_KEY təyin edilmədikdə (və ya imgbb xəta verdikdə) şəkil burada
 * saxlanılır və `/api/media/<id>` ünvanı ilə göstərilir.
 */
export interface IMediaAsset {
  name: string;
  mime: string;
  size: number;
  data: Buffer;
  createdAt: Date;
}

const MediaAssetSchema = new Schema<IMediaAsset>({
  name: { type: String, default: '' },
  mime: { type: String, required: true },
  size: { type: Number, default: 0 },
  data: { type: Buffer, required: true },
  createdAt: { type: Date, default: () => new Date() },
});

export const MediaAssetModel: Model<IMediaAsset> =
  mongoose.models.MediaAsset || mongoose.model<IMediaAsset>('MediaAsset', MediaAssetSchema);
