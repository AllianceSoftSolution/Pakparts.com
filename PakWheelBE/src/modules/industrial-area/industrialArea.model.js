import mongoose from "mongoose";

const industrialAreaSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 150,
    },
    city: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    country: {
      type: String,
      trim: true,
      maxlength: 100,
    },
  },
  { timestamps: true }
);

const IndustrialArea = mongoose.model("IndustrialArea", industrialAreaSchema);

export default IndustrialArea;