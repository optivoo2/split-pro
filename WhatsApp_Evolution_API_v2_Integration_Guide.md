# WhatsApp Evolution API v2 Integration Guide

## Table of Contents
1. [Introduction](#introduction)
2. [Prerequisites](#prerequisites)
3. [Local Installation & Deployment](#local-installation--deployment)
4. [Configuration](#configuration)
5. [Webhook Setup](#webhook-setup)
6. [Interactive Messages & Buttons](#interactive-messages--buttons)
7. [API Endpoints](#api-endpoints)
8. [Integration Examples](#integration-examples)
9. [Testing & Troubleshooting](#testing--troubleshooting)

## Introduction

Evolution API v2 is a powerful, free WhatsApp messaging API solution designed to empower small businesses and individuals. It provides a comprehensive set of endpoints for managing WhatsApp interactions, including sending messages, managing chats, handling groups, and integrating with various AI and automation tools.

### Key Features
- ✅ Send and receive WhatsApp messages
- ✅ Interactive buttons and list messages
- ✅ Webhook support for real-time events
- ✅ Integration with Chatwoot, Typebot, OpenAI, Dify
- ✅ File and media handling with S3/MinIO
- ✅ WebSocket support for real-time communication
- ✅ Docker deployment support
- ✅ Multi-instance management

## Prerequisites

Before setting up Evolution API v2, ensure you have:

- **Docker & Docker Compose** (for containerized deployment)
- **Node.js 18+** and **npm/pnpm** (for local development)
- **PostgreSQL** database
- **Redis** for caching (optional but recommended)
- **S3-compatible storage** (Amazon S3 or MinIO) for media files
- **WhatsApp Business Account** (for Cloud API integration)

## Local Installation & Deployment

### Option 1: Docker Deployment (Recommended)

#### 1. Create Docker Compose Configuration

Create a `docker-compose.yml` file:

```yaml
version: "3.7"
services:
  evolution_v2:
    image: atendai/evolution-api:v2.1.1
    container_name: evolution_api_v2
    restart: always
    ports:
      - "8080:8080"
    volumes:
      - evolution_instances:/evolution/instances
      - ./logs:/evolution/logs
    environment:
      # Server Configuration
      - SERVER_TYPE=http
      - SERVER_PORT=8080
      - SERVER_URL=http://localhost:8080
      
      # Authentication
      - AUTHENTICATION_API_KEY=your-secure-api-key-here
      - AUTHENTICATION_EXPOSE_IN_FETCH_INSTANCES=true
      
      # Database Configuration
      - DATABASE_ENABLED=true
      - DATABASE_PROVIDER=postgresql
      - DATABASE_CONNECTION_URI=postgresql://postgres:password@postgres:5432/evolution
      - DATABASE_SAVE_DATA_INSTANCE=true
      - DATABASE_SAVE_DATA_NEW_MESSAGE=true
      - DATABASE_SAVE_MESSAGE_UPDATE=true
      - DATABASE_SAVE_DATA_CONTACTS=true
      - DATABASE_SAVE_DATA_CHATS=true
      - DATABASE_SAVE_DATA_LABELS=true
      - DATABASE_SAVE_DATA_HISTORIC=true
      - DATABASE_CONNECTION_CLIENT_NAME=evolution_v2
      
      # Redis Cache Configuration
      - CACHE_REDIS_ENABLED=true
      - CACHE_REDIS_URI=redis://redis:6379/1
      - CACHE_REDIS_PREFIX_KEY=evolution_v2
      - CACHE_REDIS_SAVE_INSTANCES=false
      - CACHE_LOCAL_ENABLED=false
      
      # Webhook Configuration
      - WEBHOOK_GLOBAL_ENABLED=false
      - WEBHOOK_GLOBAL_URL=https://your-webhook-url.com/webhook
      - WEBHOOK_GLOBAL_WEBHOOK_BY_EVENTS=false
      - WEBHOOK_EVENTS_APPLICATION_STARTUP=false
      - WEBHOOK_EVENTS_QRCODE_UPDATED=true
      - WEBHOOK_EVENTS_MESSAGES_UPSERT=true
      - WEBHOOK_EVENTS_MESSAGES_UPDATE=true
      - WEBHOOK_EVENTS_MESSAGES_DELETE=true
      - WEBHOOK_EVENTS_SEND_MESSAGE=true
      - WEBHOOK_EVENTS_CONNECTION_UPDATE=true
      
      # S3/MinIO Configuration
      - S3_ENABLED=true
      - S3_ACCESS_KEY=minioadmin
      - S3_SECRET_KEY=minioadmin
      - S3_BUCKET=evolution
      - S3_PORT=9000
      - S3_ENDPOINT=minio:9000
      - S3_USE_SSL=false
      
      # WhatsApp Business API Configuration
      - WA_BUSINESS_TOKEN_WEBHOOK=your-webhook-token
      - WA_BUSINESS_URL=https://graph.facebook.com
      - WA_BUSINESS_VERSION=v20.0
      - WA_BUSINESS_LANGUAGE=en_US
      
      # WebSocket Configuration
      - WEBSOCKET_ENABLED=true
      - WEBSOCKET_GLOBAL_EVENTS=false
    depends_on:
      - postgres
      - redis
      - minio
    networks:
      - evolution_network

  postgres:
    image: postgres:15
    container_name: evolution_postgres
    restart: always
    environment:
      - POSTGRES_DB=evolution
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - evolution_network

  redis:
    image: redis:7-alpine
    container_name: evolution_redis
    restart: always
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
    networks:
      - evolution_network

  minio:
    image: minio/minio:latest
    container_name: evolution_minio
    restart: always
    command: server /data --console-address ":9001"
    environment:
      - MINIO_ROOT_USER=minioadmin
      - MINIO_ROOT_PASSWORD=minioadmin
    ports:
      - "9000:9000"
      - "9001:9001"
    volumes:
      - minio_data:/data
    networks:
      - evolution_network

volumes:
  evolution_instances:
  postgres_data:
  redis_data:
  minio_data:

networks:
  evolution_network:
    driver: bridge
```

#### 2. Deploy the Stack

```bash
# Create and start the services
docker-compose up -d

# Check service status
docker-compose ps

# View logs
docker-compose logs -f evolution_v2
```

### Option 2: Node.js Local Development

#### 1. Clone and Setup

```bash
# Clone the repository
git clone https://github.com/EvolutionAPI/evolution-api.git
cd evolution-api

# Install dependencies
npm install

# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:deploy
```

#### 2. Environment Configuration

Create a `.env` file:

```env
# Server Configuration
SERVER_TYPE=http
SERVER_PORT=8080
SERVER_URL=http://localhost:8080

# Authentication
AUTHENTICATION_API_KEY=your-secure-api-key-here
AUTHENTICATION_EXPOSE_IN_FETCH_INSTANCES=true

# Database Configuration
DATABASE_ENABLED=true
DATABASE_PROVIDER=postgresql
DATABASE_CONNECTION_URI=postgresql://postgres:password@localhost:5432/evolution
DATABASE_SAVE_DATA_INSTANCE=true
DATABASE_SAVE_DATA_NEW_MESSAGE=true
DATABASE_SAVE_MESSAGE_UPDATE=true
DATABASE_SAVE_DATA_CONTACTS=true
DATABASE_SAVE_DATA_CHATS=true
DATABASE_SAVE_DATA_LABELS=true
DATABASE_SAVE_DATA_HISTORIC=true

# Webhook Configuration
WEBHOOK_GLOBAL_ENABLED=false
WEBHOOK_GLOBAL_URL=
WEBHOOK_GLOBAL_WEBHOOK_BY_EVENTS=false
WEBHOOK_EVENTS_QRCODE_UPDATED=true
WEBHOOK_EVENTS_MESSAGES_UPSERT=true
WEBHOOK_EVENTS_CONNECTION_UPDATE=true

# Start the application
npm run start:prod
```

## Configuration

### Environment Variables Reference

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `SERVER_TYPE` | Server type (http/https) | http | Yes |
| `SERVER_PORT` | Port number | 8080 | Yes |
| `SERVER_URL` | Base URL for the server | - | Yes |
| `AUTHENTICATION_API_KEY` | Global API key | - | Yes |
| `DATABASE_ENABLED` | Enable database | false | No |
| `DATABASE_CONNECTION_URI` | Database connection string | - | If DB enabled |
| `WEBHOOK_GLOBAL_ENABLED` | Enable global webhooks | false | No |
| `WEBHOOK_GLOBAL_URL` | Global webhook URL | - | If webhooks enabled |
| `S3_ENABLED` | Enable S3 storage | false | No |
| `WEBSOCKET_ENABLED` | Enable WebSocket | false | No |

## Webhook Setup

### 1. Global Webhook Configuration

Configure global webhooks via environment variables:

```env
WEBHOOK_GLOBAL_ENABLED=true
WEBHOOK_GLOBAL_URL=https://your-domain.com/webhook
WEBHOOK_GLOBAL_WEBHOOK_BY_EVENTS=false
WEBHOOK_EVENTS_QRCODE_UPDATED=true
WEBHOOK_EVENTS_MESSAGES_UPSERT=true
WEBHOOK_EVENTS_MESSAGES_UPDATE=true
WEBHOOK_EVENTS_SEND_MESSAGE=true
WEBHOOK_EVENTS_CONNECTION_UPDATE=true
```

### 2. Instance-Specific Webhook Configuration

Configure webhooks per instance via API:

```bash
curl -X POST "http://localhost:8080/webhook/set/instance_name" \
  -H "Content-Type: application/json" \
  -H "apikey: your-api-key" \
  -d '{
    "url": "https://your-webhook-url.com/webhook",
    "webhook_by_events": false,
    "webhook_base64": false,
    "events": [
      "QRCODE_UPDATED",
      "MESSAGES_UPSERT",
      "MESSAGES_UPDATE",
      "MESSAGES_DELETE",
      "SEND_MESSAGE",
      "CONNECTION_UPDATE",
      "TYPEBOT_START",
      "TYPEBOT_CHANGE_STATUS"
    ]
  }'
```

### 3. Webhook Event Types

Available webhook events:

- `APPLICATION_STARTUP` - API startup event
- `QRCODE_UPDATED` - QR code generation/update
- `MESSAGES_UPSERT` - New message received
- `MESSAGES_UPDATE` - Message status update
- `MESSAGES_DELETE` - Message deleted
- `SEND_MESSAGE` - Message sent
- `CONNECTION_UPDATE` - WhatsApp connection status
- `CONTACTS_UPSERT` - Contact information update
- `CHATS_UPSERT` - Chat information update
- `GROUPS_UPSERT` - Group information update
- `TYPEBOT_START` - Typebot session started
- `TYPEBOT_CHANGE_STATUS` - Typebot status changed

### 4. Webhook Payload Example

```json
{
  "event": "messages.upsert",
  "instance": "instance_name",
  "data": {
    "key": {
      "remoteJid": "5511999999999@s.whatsapp.net",
      "fromMe": false,
      "id": "3EB0C431-5062-4E5E-0000-000000000000"
    },
    "pushName": "John Doe",
    "message": {
      "conversation": "Hello, this is a test message!"
    },
    "messageType": "conversation",
    "messageTimestamp": 1700000000,
    "mediaUrl": "https://files.evolution-api.com/bucket/path/to/media/file.jpg"
  }
}
```

## Interactive Messages & Buttons

### 1. Sending Button Messages

#### Quick Reply Buttons

```bash
curl -X POST "http://localhost:8080/message/sendText/instance_name" \
  -H "Content-Type: application/json" \
  -H "apikey: your-api-key" \
  -d '{
    "number": "5511999999999",
    "options": {
      "delay": 1200,
      "presence": "composing",
      "linkPreview": false
    },
    "textMessage": {
      "text": "Choose an option below:",
      "buttons": [
        {
          "buttonId": "btn_1",
          "buttonText": {
            "displayText": "Option 1"
          },
          "type": 1
        },
        {
          "buttonId": "btn_2", 
          "buttonText": {
            "displayText": "Option 2"
          },
          "type": 1
        }
      ],
      "headerText": "Please select:",
      "footerText": "Powered by Evolution API"
    }
  }'
```

#### List Messages

```bash
curl -X POST "http://localhost:8080/message/sendList/instance_name" \
  -H "Content-Type: application/json" \
  -H "apikey: your-api-key" \
  -d '{
    "number": "5511999999999",
    "options": {
      "delay": 1200,
      "presence": "composing"
    },
    "listMessage": {
      "title": "Select an option",
      "description": "Choose from the list below",
      "buttonText": "View Options",
      "footerText": "Evolution API",
      "sections": [
        {
          "title": "Main Options",
          "rows": [
            {
              "title": "Option 1",
              "description": "Description for option 1", 
              "rowId": "opt_1"
            },
            {
              "title": "Option 2",
              "description": "Description for option 2",
              "rowId": "opt_2"
            }
          ]
        }
      ]
    }
  }'
```

### 2. Handling Button Responses

Button interactions are received via webhooks. Example webhook payload for button interaction:

```json
{
  "event": "messages.upsert",
  "instance": "instance_name", 
  "data": {
    "key": {
      "remoteJid": "5511999999999@s.whatsapp.net",
      "fromMe": false,
      "id": "3EB0C431-5062-4E5E-0000-000000000000"
    },
    "pushName": "John Doe",
    "message": {
      "buttonsResponseMessage": {
        "selectedButtonId": "btn_1",
        "selectedDisplayText": "Option 1",
        "contextInfo": {
          "stanzaId": "original_message_id"
        }
      }
    },
    "messageType": "buttonsResponseMessage"
  }
}
```

### 3. List Response Handling

```json
{
  "event": "messages.upsert",
  "instance": "instance_name",
  "data": {
    "key": {
      "remoteJid": "5511999999999@s.whatsapp.net", 
      "fromMe": false,
      "id": "3EB0C431-5062-4E5E-0000-000000000000"
    },
    "pushName": "John Doe",
    "message": {
      "listResponseMessage": {
        "singleSelectReply": {
          "selectedRowId": "opt_1"
        },
        "contextInfo": {
          "stanzaId": "original_message_id"
        }
      }
    },
    "messageType": "listResponseMessage"
  }
}
```

## API Endpoints

### Instance Management

#### Create Instance

```bash
curl -X POST "http://localhost:8080/instance/create" \
  -H "Content-Type: application/json" \
  -H "apikey: your-api-key" \
  -d '{
    "instanceName": "my_instance",
    "token": "optional_instance_token",
    "qrcode": true,
    "integration": "WHATSAPP-BAILEYS",
    "webhookUrl": "https://your-webhook-url.com/webhook",
    "webhookByEvents": false,
    "webhookBase64": false,
    "events": [
      "APPLICATION_STARTUP",
      "QRCODE_UPDATED", 
      "MESSAGES_UPSERT",
      "CONNECTION_UPDATE"
    ]
  }'
```

#### Get Instance Info

```bash
curl -X GET "http://localhost:8080/instance/fetchInstances" \
  -H "apikey: your-api-key"
```

#### Connect Instance

```bash
curl -X GET "http://localhost:8080/instance/connect/my_instance" \
  -H "apikey: your-api-key"
```

### Message Endpoints

#### Send Text Message

```bash
curl -X POST "http://localhost:8080/message/sendText/my_instance" \
  -H "Content-Type: application/json" \
  -H "apikey: your-api-key" \
  -d '{
    "number": "5511999999999",
    "options": {
      "delay": 1200,
      "presence": "composing"
    },
    "textMessage": {
      "text": "Hello from Evolution API!"
    }
  }'
```

#### Send Media Message

```bash
curl -X POST "http://localhost:8080/message/sendMedia/my_instance" \
  -H "Content-Type: application/json" \
  -H "apikey: your-api-key" \
  -d '{
    "number": "5511999999999",
    "options": {
      "delay": 1200,
      "presence": "composing"
    },
    "mediaMessage": {
      "mediatype": "image",
      "media": "https://example.com/image.jpg",
      "caption": "Image caption"
    }
  }'
```

### Chat Management

#### Get Chats

```bash
curl -X GET "http://localhost:8080/chat/findChats/my_instance" \
  -H "apikey: your-api-key"
```

#### Get Messages

```bash
curl -X GET "http://localhost:8080/chat/findMessages/my_instance" \
  -H "apikey: your-api-key" \
  -G -d "remoteJid=5511999999999@s.whatsapp.net" \
  -d "limit=50"
```

## Integration Examples

### 1. Webhook Handler Example (Node.js/Express)

```javascript
const express = require('express');
const app = express();

app.use(express.json());

app.post('/webhook', (req, res) => {
  const { event, instance, data } = req.body;
  
  console.log(`Received event: ${event} from instance: ${instance}`);
  
  switch (event) {
    case 'messages.upsert':
      handleNewMessage(data);
      break;
    case 'qrcode.updated':
      handleQRCodeUpdate(data);
      break;
    case 'connection.update':
      handleConnectionUpdate(data);
      break;
    default:
      console.log('Unhandled event:', event);
  }
  
  res.status(200).json({ status: 'ok' });
});

function handleNewMessage(data) {
  const { message, key, pushName } = data;
  
  // Handle button responses
  if (message.buttonsResponseMessage) {
    const selectedButton = message.buttonsResponseMessage.selectedButtonId;
    console.log(`Button clicked: ${selectedButton} by ${pushName}`);
    
    // Send response based on button
    switch (selectedButton) {
      case 'btn_1':
        sendTextMessage(key.remoteJid, 'You selected Option 1!');
        break;
      case 'btn_2':
        sendTextMessage(key.remoteJid, 'You selected Option 2!');
        break;
    }
  }
  
  // Handle list responses
  if (message.listResponseMessage) {
    const selectedOption = message.listResponseMessage.singleSelectReply.selectedRowId;
    console.log(`List option selected: ${selectedOption} by ${pushName}`);
    
    sendTextMessage(key.remoteJid, `You selected: ${selectedOption}`);
  }
  
  // Handle regular text messages
  if (message.conversation) {
    const text = message.conversation.toLowerCase();
    
    if (text.includes('menu') || text.includes('options')) {
      sendButtonMessage(key.remoteJid);
    }
  }
}

function handleQRCodeUpdate(data) {
  console.log('QR Code updated:', data.qrcode);
  // You can save the QR code or display it in your frontend
}

function handleConnectionUpdate(data) {
  console.log('Connection status:', data.state);
  // Handle connection states: connecting, open, close
}

async function sendTextMessage(number, text) {
  try {
    const response = await fetch('http://localhost:8080/message/sendText/my_instance', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': 'your-api-key'
      },
      body: JSON.stringify({
        number: number.replace('@s.whatsapp.net', ''),
        textMessage: { text }
      })
    });
    
    const result = await response.json();
    console.log('Message sent:', result);
  } catch (error) {
    console.error('Error sending message:', error);
  }
}

async function sendButtonMessage(number) {
  try {
    const response = await fetch('http://localhost:8080/message/sendText/my_instance', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': 'your-api-key'
      },
      body: JSON.stringify({
        number: number.replace('@s.whatsapp.net', ''),
        textMessage: {
          text: "Welcome! Please choose an option:",
          buttons: [
            {
              buttonId: "info_btn",
              buttonText: { displayText: "Get Info" },
              type: 1
            },
            {
              buttonId: "support_btn", 
              buttonText: { displayText: "Support" },
              type: 1
            },
            {
              buttonId: "catalog_btn",
              buttonText: { displayText: "View Catalog" },
              type: 1
            }
          ],
          headerText: "Main Menu",
          footerText: "Select an option to continue"
        }
      })
    });
    
    const result = await response.json();
    console.log('Button message sent:', result);
  } catch (error) {
    console.error('Error sending button message:', error);
  }
}

app.listen(3000, () => {
  console.log('Webhook server running on port 3000');
});
```

### 2. Integration with Chatwoot

```bash
curl -X POST "http://localhost:8080/chatwoot/set/my_instance" \
  -H "Content-Type: application/json" \
  -H "apikey: your-api-key" \
  -d '{
    "enabled": true,
    "accountId": "1",
    "token": "your-chatwoot-token",
    "url": "https://your-chatwoot-domain.com",
    "signMsg": true,
    "reopenConversation": true,
    "conversationPending": false,
    "nameInbox": "WhatsApp Evolution",
    "mergeBrazilContacts": true,
    "importContacts": true,
    "importMessages": true,
    "daysLimitImportMessages": 2,
    "signDelimiter": "\n",
    "autoCreate": true,
    "organization": "Your Organization",
    "logo": "https://your-domain.com/logo.png"
  }'
```

### 3. Integration with OpenAI

```bash
# Create OpenAI credentials
curl -X POST "http://localhost:8080/openai/creds/my_instance" \
  -H "Content-Type: application/json" \
  -H "apikey: your-api-key" \
  -d '{
    "name": "main_openai_key",
    "apiKey": "sk-proj-your-openai-api-key"
  }'

# Create OpenAI bot
curl -X POST "http://localhost:8080/openai/create/my_instance" \
  -H "Content-Type: application/json" \
  -H "apikey: your-api-key" \
  -d '{
    "enabled": true,
    "openaiCredsId": "creds-id-from-previous-call",
    "botType": "assistant",
    "assistantId": "asst_your_assistant_id",
    "triggerType": "keyword",
    "triggerOperator": "contains",
    "triggerValue": "ai",
    "expire": 20,
    "keywordFinish": "#EXIT",
    "delayMessage": 1000,
    "unknownMessage": "I didn't understand. Type #EXIT to end.",
    "listeningFromMe": false,
    "stopBotFromMe": false,
    "keepOpen": false,
    "debounceTime": 10,
    "speechToText": true
  }'
```

## Testing & Troubleshooting

### 1. Health Check

```bash
curl -X GET "http://localhost:8080/health" \
  -H "apikey: your-api-key"
```

### 2. Instance Status Check

```bash
curl -X GET "http://localhost:8080/instance/connectionState/my_instance" \
  -H "apikey: your-api-key"
```

### 3. Common Issues & Solutions

#### QR Code Not Generating
- Check if the instance is properly created
- Verify WebSocket connection
- Ensure instance is not already connected

#### Webhooks Not Receiving Events
- Verify webhook URL is accessible from the internet
- Check if webhook events are properly configured
- Test webhook endpoint manually

#### Messages Not Sending
- Check instance connection status
- Verify phone number format (include country code)
- Ensure API key is correct

#### Database Connection Issues
- Verify PostgreSQL is running
- Check database credentials in environment variables
- Run database migrations

### 4. Logging & Debugging

Enable detailed logging by setting environment variables:

```env
LOG_LEVEL=DEBUG
LOG_COLOR=true
LOG_BAILEYS=false
```

View logs in Docker:

```bash
docker-compose logs -f evolution_v2
```

### 5. WebSocket Testing

Test WebSocket connection:

```javascript
const io = require('socket.io-client');

const socket = io('ws://localhost:8080/my_instance', {
  transports: ['websocket']
});

socket.on('connect', () => {
  console.log('Connected to Evolution API WebSocket');
});

socket.on('qrcode.updated', (data) => {
  console.log('QR Code updated:', data);
});

socket.on('connection.update', (data) => {
  console.log('Connection update:', data);
});

socket.on('messages.upsert', (data) => {
  console.log('New message:', data);
});

socket.on('disconnect', () => {
  console.log('Disconnected from WebSocket');
});
```

## Production Deployment Considerations

### 1. Security
- Use strong API keys
- Enable HTTPS/TLS
- Implement rate limiting
- Use environment-specific configurations

### 2. Scaling
- Use Docker Swarm or Kubernetes
- Implement load balancing
- Use Redis for session storage
- Consider database clustering

### 3. Monitoring
- Set up health checks
- Monitor webhook delivery success rates
- Track message success/failure rates
- Monitor resource usage

### 4. Backup & Recovery
- Regular database backups
- S3/MinIO backup strategies
- Instance configuration backups
- Disaster recovery procedures

## Conclusion

Evolution API v2 provides a robust, feature-rich solution for WhatsApp integration. This guide covers the essential aspects of installation, configuration, webhook handling, and interactive message implementation. 

For additional features and advanced configurations, refer to the [official Evolution API documentation](https://doc.evolution-api.com/v2).

---

**Need Help?**
- 📚 Official Documentation: https://doc.evolution-api.com/v2
- 🐛 GitHub Issues: https://github.com/EvolutionAPI/evolution-api
- 💬 Community Support: Join the Evolution API community for support and discussions
