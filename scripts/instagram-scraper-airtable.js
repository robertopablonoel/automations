// Airtable automation script for Instagram profile scraping
const inputConfig = input.config();
const instagramHandle = inputConfig.instagram_handle || "";
const tiktokHandle = inputConfig.tiktok_handle || "";
const existingEmail = inputConfig.email || "";

const apiToken = input.secret("APIFY_API_TOKEN");
const actorId = "apify~instagram-profile-scraper";

// Initialize default outputs - preserve existing email
let outputData = {
  insta_follower_count: 0,
  bio: "(No handle provided)",
  email: existingEmail,
  instagram_handle: instagramHandle || "",
  data_reliability: "Data is Reliable"
};

try {
  // Use Instagram handle if provided, otherwise fallback to TikTok handle
  let handleToUse = instagramHandle || tiktokHandle;
  
  // Strip leading @ if present
  if (handleToUse) {
    handleToUse = handleToUse.replace(/^@/, '');
  }

  if (!handleToUse) {
    console.error("No handle provided - need either Instagram or TikTok handle");
    // Will use default outputs
  } else {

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

    // Prepare the request
    const inputData = {
      usernames: [handleToUse]
    };

    // Make the API call
    const response = await fetch(
      `https://api.apify.com/v2/acts/${actorId}/run-sync-get-dataset-items?token=${apiToken}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(inputData),
      }
    );

    if (!response.ok) {
      console.error(`API request failed: ${response.status} ${response.statusText}`);
      outputData.bio = "(Error fetching Instagram data)";
    } else {
      const result = await response.json();

      // Process the results
      if (result && result.length > 0) {
        const profile = result[0];
        const bio = profile.biography || "";
        
        // Extract emails from bio (just the first one)
        const bioEmails = extractEmails(bio);
        
        // Update output data - only use new email if no existing email
        // Set instagram_handle to whatever handle successfully returned data
        const isGuessed = !instagramHandle;
        const newEmail = existingEmail || bioEmails[0] || "";
        
        // Determine data reliability
        let dataReliability = "Data is Reliable";
        if (isGuessed) {
          if (!existingEmail && bioEmails[0]) {
            dataReliability = "Guessed Instagram + Email";
          } else {
            dataReliability = "Guessed Instagram";
          }
        }
        
        outputData = {
          insta_follower_count: profile.followersCount,
          bio: bio || "(No bio)",
          email: newEmail,
          instagram_handle: profile.followersCount > 0 ? handleToUse : "",
          data_reliability: dataReliability
        };
      } else {
        console.error("No Instagram data found for handle:", handleToUse);
        outputData.bio = "(Profile not found)";
      }
    }
  }
} catch (error) {
  console.error("Error in Instagram scraper:", error.message);
  // Keep default output values
}

// Always set outputs, even if there was an error
output.set("insta_follower_count", outputData.insta_follower_count || 0);
output.set("bio", outputData.bio || "");
output.set("email", outputData.email || "");
output.set("instagram_handle", outputData.instagram_handle || "");
output.set("data_reliability", outputData.data_reliability || "Data is Reliable");