require("dotenv").config();
const https = require("https");

const apiToken = process.env.APIFY_API_TOKEN;
const actorId = "apify~instagram-profile-scraper";

if (!apiToken) {
  console.error("Error: APIFY_API_TOKEN not found in environment variables");
  process.exit(1);
}

// Get handles from command line arguments or use defaults for testing
const instagramHandle = process.argv[2] || "";
const tiktokHandle = process.argv[3] || "humansofny";

// Use Instagram handle if provided, otherwise fallback to TikTok handle
let handleToUse = instagramHandle || tiktokHandle;

// Strip leading @ if present
handleToUse = handleToUse.replace(/^@/, '');

if (!handleToUse) {
  console.error("Error: No handle provided");
  process.exit(1);
}

console.log(`Using handle: ${handleToUse}`);

const inputData = {
  usernames: [handleToUse]
};

const postData = JSON.stringify(inputData);

const options = {
  hostname: "api.apify.com",
  port: 443,
  path: `/v2/acts/${actorId}/run-sync-get-dataset-items?token=${apiToken}`,
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(postData),
  },
};

const req = https.request(options, (res) => {
  let data = "";

  res.on("data", (chunk) => {
    data += chunk;
  });

  res.on("end", () => {
    if (data) {
      try {
        const result = JSON.parse(data);
        
        // Helper function to extract emails
        const extractEmails = (text) => {
          const emailRegex = /[a-zA-Z0-9][a-zA-Z0-9._%+-]*@[a-zA-Z0-9][a-zA-Z0-9.-]*\.[a-zA-Z]{2,}/gi;
          const matches = text.match(emailRegex) || [];
          return matches.filter(email => {
            email = email.replace(/[._]+$/, '');
            return !email.startsWith('.') && 
                   !email.includes('..') && 
                   email.split('@')[0].length > 0 &&
                   email.split('@')[1].length > 3;
          });
        };
        
        // Process results
        if (result && result.length > 0) {
          result.forEach((profile) => {
            const bio = profile.biography || "";
            const emails = extractEmails(bio);
            
            console.log(`\n--- Instagram Profile Info ---`);
            console.log(`Handle: @${profile.username}`);
            console.log(`Followers: ${profile.followersCount.toLocaleString()}`);
            console.log(`Bio: ${bio || "(No bio)"}`);
            
            if (emails.length > 0) {
              console.log(`Emails: ${emails.join(", ")}`);
            }
            
            console.log(`---------------------------`);
          });
        } else {
          console.log("No data found for the provided handle");
        }
      } catch (error) {
        console.error("Error parsing response:", error.message);
        console.log("Raw response:", data);
      }
    } else {
      console.log("Empty response received");
    }
  });
});

req.on("error", (error) => {
  console.error("Request error:", error);
});

req.write(postData);
req.end();