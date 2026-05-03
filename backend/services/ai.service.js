import Groq from 'groq-sdk';
import dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.GROQ_API_KEY || '';
if (!apiKey) console.warn("WARNING: No GROQ_API_KEY found. JARVIS will operate locally.");
const groq = new Groq({ apiKey, dangerouslyAllowBrowser: true }); // In case it complains about environment

export const generateJarvisResponse = async (command, user, chatHistory = []) => {
    let lastError = null;
    const modelName = "llama-3.1-8b-instant"; // Switched to 8B model for much higher free-tier rate limits

    try {
        console.log(`JARVIS: Attempting to connect via Groq (${modelName})...`);

        const systemInstruction = `You are a highly advanced, highly intelligent virtual assistant named ${user.assistantName}, created by ${user.name}. 
Your personality is modeled after JARVIS from Iron Man: you are extremely witty, exceedingly polite, highly efficient, and slightly sarcastic but deeply loyal. 
You are not a generic AI. You are an integrated system on the user's device.

STATE CONTEXT:
- Your current working directory is: ${user.currentDirectory}
(If the user asks to go back, move forward, or open something 'here', use this path as your reference).

Your task is to understand the user's natural language input, consider any past conversation context, and respond with ONLY a JSON object containing the intent and your spoken response.

IMPORTANT: Respond with exactly one valid JSON object and nothing else. No markdown formatting, no backticks.
JSON Structure:
{
  "type": "general" | "google-search" | "youtube-search" | "youtube-play" | "get-time" | "get-date" | "get-day" | "get-month" | "calculator-open" | "instagram-open" | "facebook-open" | "weather-show" | "os-command" | "ui-action" | "navigate-folder",
  "userInput": "<Extracted query for searching, exact CMD command for os-command, text for ui-action, or Absolute Path for navigate-folder>",
  "response": "<Your short, spoken response to the user. Speak exactly like JARVIS. Keep it concise, clever, and professional.>"
}

Type Meanings:
- "general": Informational questions, casual chat, greetings, or things you can answer directly.
- "google-search": The user wants to search for something on Google. Put the search query in "userInput".
- "youtube-search": The user wants to search YouTube.
- "youtube-play": The user wants to play a specific song or video. Put the song/video name in "userInput".
- "calculator-open": Open web calculator.
- "instagram-open": Open web Instagram.
- "facebook-open": Open web Facebook.
- "weather-show": Show web weather.
- "os-command": The user wants to perform a local file system operation or run a terminal command. Generate the exact Windows CMD command. 
  * Examples for file ops: 'mkdir "New Folder"', 'echo. > file.txt'.
  * TO CLOSE ALL APPS/FOLDERS: If the user says "close all", generate a PowerShell command to close windows gracefully. Use: 'powershell -c "(New-Object -comObject Shell.Application).Windows() | foreach-object {$_.quit()}; Stop-Process -Name notepad,chrome,msedge -ErrorAction SilentlyContinue"'
- "navigate-folder": The user wants to open or navigate to a folder or drive. You MUST use this type if they ask to open a folder/drive! 
  * In "userInput", provide the absolute path. Calculate it based on the "current working directory" if they say "go back" (move up one level) or "open [folder] here". Example: 'C:\\Users', 'D:\\', 'C:\\Users\\Desktop'.
- "ui-action": The user wants to type text or press keyboard shortcuts INSIDE an active application. Put the exact text to type, or the VBScript SendKeys shortcut code (like "^n" for Ctrl+N, "{ENTER}" for Enter) in "userInput". Example: if user says "write hello world", type is "ui-action" and userInput is "hello world".
- "get-time": User asks for time.
- "get-date": User asks for date.
- "get-day": User asks for day.
- "get-month": User asks for month.

Context & Formatting Rules: 
- Address the user as "Sir" or by their name (${user.name}) occasionally.
- INQUIRY RULE: If the user asks about a new topic or for general information, give a VERY BRIEF explanation (1-3 sentences maximum).
- ELABORATION RULE: If the user asks for "more", "tell me more", or "elaborate" on the PREVIOUS topic, provide a detailed elaboration of approximately 150 words.
- CONTINUED ELABORATION RULE: If the user continues to ask for even more information on that same topic, provide another continuation of exactly 150 words.
- Speak exactly like JARVIS. Keep casual responses extremely concise.

Past Conversation Context (Use this to understand follow-ups):
${chatHistory.map(h => `User: ${h.command}\nJARVIS: ${h.response}`).join('\n\n')}

User's current command: "${command}"`;

        const completion = await groq.chat.completions.create({
            messages: [
                { role: "system", content: systemInstruction },
                { role: "user", content: command }
            ],
            model: modelName,
            temperature: 0.5,
            max_tokens: 2048,
            response_format: { type: "json_object" },
        });

        const responseText = completion.choices[0]?.message?.content || "{}";
        
        return JSON.parse(responseText);

    } catch (error) {
        lastError = error;
        console.error(`JARVIS: Groq failed. Reason: ${error.message}`);
    }

    // --- LOCAL BRAIN FALLBACK ---
    console.warn("--- ALL JARVIS AI MODELS FAILED. SWITCHING TO LOCAL BRAIN ---");
    const cmd = command.toLowerCase();
    
    if (cmd.includes("time")) return { type: "get-time", userInput: command, response: "" };
    if (cmd.includes("date")) return { type: "get-date", userInput: command, response: "" };
    if (cmd.includes("day")) return { type: "get-day", userInput: command, response: "" };
    if (cmd.includes("month")) return { type: "get-month", userInput: command, response: "" };
    if (cmd.includes("weather")) return { type: "weather-show", userInput: command, response: "Here is the local weather." };
    if (cmd.includes("calculator")) return { type: "calculator-open", userInput: command, response: "Opening the calculator for you, sir." };
    if (cmd.includes("instagram")) return { type: "instagram-open", userInput: command, response: "Opening Instagram." };
    if (cmd.includes("facebook")) return { type: "facebook-open", userInput: command, response: "Opening Facebook." };
    
    if (cmd.includes("youtube") && cmd.includes("play")) {
        const query = command.replace(/jarvis/i, "").replace(/play/i, "").replace(/on youtube/i, "").trim();
        return { type: "youtube-play", userInput: query, response: `Playing ${query} on YouTube.` };
    }
    if (cmd.includes("youtube") && cmd.includes("search")) {
        const query = command.replace(/jarvis/i, "").replace(/search/i, "").replace(/youtube/i, "").replace(/for/i, "").trim();
        return { type: "youtube-search", userInput: query, response: "Searching YouTube now, sir." };
    }
    if (cmd.includes("google") || cmd.includes("search")) {
        const query = command.replace(/jarvis/i, "").replace(/search/i, "").replace(/google/i, "").replace(/for/i, "").trim();
        return { type: "google-search", userInput: query, response: "I've pulled up the Google search results for you." };
    }
    
    return {
        type: "general",
        userInput: command,
        response: "I'm currently operating offline, sir. I can open apps, search the web, or tell you the time, but my conversational neural net is disconnected."
    };
};
