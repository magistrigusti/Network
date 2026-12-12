import { model, models, Schema, type Model } from 'mongoose';

type HubLinkRecord = {
  _id: string;
  userId: string;
};

const hubLinkSchema = new Schema<HubLinkRecord>({
  _id: { type: String, required: true },
  userId: { type: String, required: true, unique: true },
}, { timestamps: true, versionKey: false });

export default (models.HubLink as Model<HubLinkRecord> | undefined)
  ?? model<HubLinkRecord>('HubLink', hubLinkSchema);
