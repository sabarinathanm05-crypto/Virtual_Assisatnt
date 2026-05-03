import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';
import Conversation from './conversation.model.js';

const User = sequelize.define('User', {
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    assistantName: {
        type: DataTypes.STRING
    },
    assistantImage: {
        type: DataTypes.STRING
    },
    currentDirectory: {
        type: DataTypes.STRING,
        defaultValue: 'C:\\'
    }
}, {
    timestamps: true
});

// Relationships
User.hasMany(Conversation, { foreignKey: 'userId', onDelete: 'CASCADE' });
Conversation.belongsTo(User, { foreignKey: 'userId' });

export default User;