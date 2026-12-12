import { model, models, Schema, type Model } from 'mongoose';

type HubCodeRecord = {
  _id: string;
  challenge: string;
  userId: string;
  expiresAt: Date;
};

const hubCodeSchema = new Schema<HubCodeRecord>({
  _id: { type: String, required: true },
  challenge: { type: String, required: true },
  userId: { type: String, required: true },
  expiresAt: { type: Date, required: true },
}, { versionKey: false });

hubCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default (models.HubCode as Model<HubCodeRecord> | undefined)
  ?? model<HubCodeRecord>('HubCode', hubCodeSchema);
