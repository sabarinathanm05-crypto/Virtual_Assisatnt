import uploadOnCloudinary from "../config/cloudinary.js"
import { generateJarvisResponse } from "../services/ai.service.js"
import { handleCommandType } from "../services/command.service.js"
import User from "../models/user.model.js"
import Conversation from "../models/conversation.model.js"

export const getCurrentUser=async (req,res)=>{
    try {
        const userId=req.userId
        const user = await User.findByPk(userId, { attributes: { exclude: ['password'] } })
        if(!user){
            return res.status(400).json({message:"user not found"})
        }

        // Fetch recent conversations for the frontend history view
        const history = await Conversation.findAll({ 
            where: { userId }, 
            order: [['createdAt', 'DESC']], 
            limit: 20 
        });

        // Add history as simple strings for frontend compatibility, or just send the object
        const userWithHistory = user.toJSON();
        userWithHistory.history = history.reverse().map(h => h.command);

        return res.status(200).json(userWithHistory)     
    } catch (error) {
        return res.status(400).json({message:"get current user error"}) 
    }
}

export const updateAssistant=async (req,res)=>{
   try {
      const {assistantName,imageUrl}=req.body
      let assistantImage;
      if(req.file){
         assistantImage=await uploadOnCloudinary(req.file.path)
      }else{
         assistantImage=imageUrl
      }

      await User.update({
         assistantName,assistantImage
      }, { where: { id: req.userId } });
      const user = await User.findByPk(req.userId, { attributes: { exclude: ['password'] } });
      return res.status(200).json(user)

   } catch (error) {
       return res.status(400).json({message:"updateAssistantError user error"}) 
   }
}

export const askToAssistant=async (req,res)=>{
   try {
      const {command}=req.body
      const user=await User.findByPk(req.userId);
      const userName=user.name
      const assistantName=user.assistantName

      // Fetch recent history to provide context to JARVIS
      const pastConversations = await Conversation.findAll({
         where: { userId: req.userId },
         order: [['createdAt', 'DESC']],
         limit: 10
      });
      pastConversations.reverse();

      let gemResult;
      try {
         // Generate JARVIS Response using the new AI Service
         gemResult = await generateJarvisResponse(command, user, pastConversations);
      } catch (aiError) {
         console.error("AI Generation Error:", aiError);
         return res.json({
             type: "general",
             userInput: command,
             response: "I'm sorry sir, I seem to be experiencing a connection issue with my neural net."
         });
      }

      const { type, userInput, response } = gemResult;

      // Handle predefined commands or wrap AI response
      const finalResult = await handleCommandType(type, userInput, response, user);

      // Log the conversation to the database
      await Conversation.create({
         userId: req.userId,
         command: command,
         response: finalResult.response,
         type: finalResult.type
      });

      return res.json(finalResult);

   } catch (error) {
      console.error(error);
      return res.status(500).json({ response: "I encountered an unexpected system error, sir." })
   }
}