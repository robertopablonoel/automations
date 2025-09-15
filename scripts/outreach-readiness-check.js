// Airtable automation script to check if a record is ready for outreach
const inputConfig = input.config();
const instagramHandle = inputConfig.instagram_handle || "";
const email = inputConfig.email || "";
const dataReliability = inputConfig.data_reliability || "";

// Check if ready for outreach
let outreachStatus = "Pending Data Verification";

if ((instagramHandle || email) && dataReliability === "Data is Reliable") {
  outreachStatus = "Ready for Outreach";
}

// Set the output
output.set("outreach_status", outreachStatus);
