// Next.js API Route Handler (app/api/summarize/route.js)

// This helper converts the File object (Blob) from the FormData into the 
// Base64 format required by the Gemini API for inline image data.
// We must do this on the server side before calling the API.
async function fileToGenerativePart(file) {
  // Convert the File object into an ArrayBuffer
  const buffer = Buffer.from(await file.arrayBuffer());
  
  // Return the structure expected by the Gemini API for inline image data
  return {
    inlineData: {
      data: buffer.toString("base64"),
      // Ensure we use the correct mime type from the file object
      mimeType: file.type, 
    },
  };
}

// Define the system instruction to act as your "agent"
const SYSTEM_INSTRUCTION = `You are an expert content analysis agent. Your task is to analyze the provided image (screenshot). 
First, extract all visible and discernible text and describe the core components of the image's layout.
Second, synthesize this information into a concise, professional summary that captures the main topic or purpose of the content. 
The final output MUST be a single, clean paragraph of less than 150 words. Do not use markdown headers or bullet points.`;


export async function POST(req) {
  // 1. Get API Key and validate from environment variables
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "GEMINI_API_KEY not configured in .env.local" }), { status: 500 });
  }

  try {
    // 2. Extract file from request (FormData)
    const formData = await req.formData();
    // The key "image" must match the key used in your frontend's formData.append("image", file)
    const imageFile = formData.get("image");

    if (!imageFile || typeof imageFile === 'string') {
      return new Response(JSON.stringify({ error: "No valid image file provided" }), { status: 400 });
    }

    // 3. Convert image file to Gemini GenerativePart format
    const imagePart = await fileToGenerativePart(imageFile);

    // 4. Construct the prompt payload
    const payload = {
      contents: [
        {
          role: "user",
          parts: [
            // The image data
            imagePart, 
            // A simple trigger prompt to execute the system instruction
            { text: "Analyze this screenshot and generate the summary." } 
          ],
        }
      ],
      // Use system instruction to enforce the agent's behavior and output format
      systemInstruction: {
          parts: [{ text: SYSTEM_INSTRUCTION }]
      },
    };

    // 5. Call the Gemini API (using gemini-2.5-flash for multimodal vision tasks)
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
    
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      // Handle API errors (e.g., rate limits, invalid key)
      const errorData = await response.json();
      console.error("Gemini API Error:", errorData);
      return new Response(
        JSON.stringify({ 
          error: "Analysis failed. Check your API key and quotas.", 
          details: errorData.error?.message || response.statusText 
        }), 
        { status: response.status }
      );
    }

    const result = await response.json();
    
    // Extract the final generated text summary
    const summary = result.candidates?.[0]?.content?.parts?.[0]?.text || "Analysis failed to produce a summary.";

    // 6. Return the summary to the frontend
    return new Response(JSON.stringify({ summary }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
    
  } catch (error) {
    console.error("Server processing error:", error);
    return new Response(JSON.stringify({ error: "Internal server error during analysis." }), {
      status: 500,
    });
  }
}