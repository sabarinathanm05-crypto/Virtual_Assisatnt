import moment from 'moment';
import { exec } from 'child_process';

export const handleCommandType = async (type, userInput, aiResponse, user) => {
    switch (type) {
        case 'navigate-folder':
            if (userInput && user) {
                try {
                    // Update the user's current directory in the DB
                    user.currentDirectory = userInput;
                    await user.save();
                    
                    // Open the folder in File Explorer
                    exec(`explorer "${userInput}"`, (error) => {
                        if (error) console.error(`Navigate Error: ${error.message}`);
                    });
                } catch (err) {
                    console.error("Failed to update user directory:", err);
                }
            }
            return {
                type,
                userInput,
                response: aiResponse || "Navigating there now, sir."
            };
        case 'os-command':
            if (userInput) {
                exec(userInput, (error, stdout, stderr) => {
                    if (error) {
                        console.error(`OS Command Error: ${error.message}`);
                    }
                });
            }
            return {
                type,
                userInput,
                response: aiResponse || "Executing system command, sir."
            };
        case 'ui-action':
            if (userInput) {
                // Escape quotes safely
                const safeInput = userInput.replace(/"/g, '""');
                const script = `echo set W=WScript.CreateObject("WScript.Shell") > tmp.vbs && echo WScript.Sleep 500 >> tmp.vbs && echo W.SendKeys "${safeInput}" >> tmp.vbs && cscript //nologo tmp.vbs && del tmp.vbs`;
                exec(script, (error) => {
                    if (error) console.error(`UI Action Error: ${error.message}`);
                });
            }
            return {
                type,
                userInput,
                response: aiResponse || "Typing that now, sir."
            };
        case 'get-date':
            return {
                type,
                userInput,
                response: aiResponse || `The current date is ${moment().format("YYYY-MM-DD")}`
            };
        case 'get-time':
            return {
                type,
                userInput,
                response: aiResponse || `The time is ${moment().format("hh:mm A")}`
            };
        case 'get-day':
            return {
                type,
                userInput,
                response: aiResponse || `Today is ${moment().format("dddd")}`
            };
        case 'get-month':
            return {
                type,
                userInput,
                response: aiResponse || `It is currently ${moment().format("MMMM")}`
            };
        case 'google-search':
        case 'youtube-search':
        case 'youtube-play':
        case 'general':
        case 'calculator-open':
        case 'instagram-open':
        case 'facebook-open':
        case 'weather-show':
            return {
                type,
                userInput,
                response: aiResponse
            };
        default:
            return {
                type: 'general',
                userInput,
                response: aiResponse || "I didn't quite catch that, sir."
            };
    }
};
