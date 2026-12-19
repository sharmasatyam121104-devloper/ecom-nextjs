import mongoose, { Schema, model, models, type Model } from "mongoose";

export interface IImage extends mongoose.Document {
  data: Buffer;
  contentType: string;
}

const imageSchema = new Schema<IImage>(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
  },
  { timestamps: true }
);

const ImageModel: Model<IImage> =
  (models.Image as Model<IImage> | undefined) ??
  model<IImage>("Image", imageSchema);

export default ImageModel;