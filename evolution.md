Upgrade to Business Edition
Logo

Home
local

Dashboard

Templates

Stacks
Containers
Images
Networks
Volumes
Events

Host

Administration

User-related


Environment-related

Registries

Logs

Notifications

Settings

New version available 2.33.2
DismissSee what's new
Community Edition
2.33.1 LTS
Containers>evolution-api
Container details


recyul
Actions
 
Container status
ID	4de1e5ad4ae49be1f2a41ff468e40dca26ea5bba8a85bde553cce5c6581511cf
Name	evolution-api 
Status	 Running for 19 hours
Created	2025-09-25 15:55:48
Start time	2025-09-25 15:55:49
Container webhook
Business Feature
Access control
Ownership	administrators
Create image
You can create an image from this container, this allows you to backup important data or save helpful configurations. You'll be able to spin up another container based on this image afterward.
Registry
Docker Hub (anonymous)
Image
docker.io
e.g. my-image:my-tag
Image name is required.
You are currently using an anonymous account to pull images from DockerHub and will be limited to 100 pulls every 6 hours. You can configure DockerHub authentication in the Registries View. Remaining pulls: 100/100
Note: if you don't specify the tag in the image name, latest will be used.
Container details
Image	atendai/evolution-api:latest@sha256:50b15c648e90b09323ef49cf6371754b0c698fb1be38c54ff4e02db68bc648d0
CMD	
ENTRYPOINT	/bin/bash -c . ./Docker/scripts/deploy_database.sh && npm run start:prod
ENV	
AUTHENTICATION_API_KEY	2pR0OGvUrvy6QUjE53SMAFsgIpA2JEj2
AUTHENTICATION_EXPOSE_IN_FETCH_INSTANCES	true
CACHE_LOCAL_ENABLED	false
CACHE_REDIS_ENABLED	true
CACHE_REDIS_PREFIX_KEY	evolution
CACHE_REDIS_SAVE_INSTANCES	false
CACHE_REDIS_TTL	604800
CACHE_REDIS_URI	redis://default:e5ae065b9676e812bd2f@evolution-api-redis:6379
CONFIG_SESSION_PHONE_CLIENT	Evolution API
CONFIG_SESSION_PHONE_NAME	Chrome
CONFIG_SESSION_PHONE_VERSION	2.3000.1024493443
CORS_CREDENTIALS	true
CORS_METHODS	GET,POST,PUT,DELETE
CORS_ORIGIN	*
DATABASE_CONNECTION_CLIENT_NAME	evolution_exchange
DATABASE_CONNECTION_URI	postgres://postgres:404c21ce7bb4cfa11a67@evolution-api-db:5432/n8n
DATABASE_DELETE_MESSAGE	true
DATABASE_PROVIDER	postgresql
DATABASE_SAVE_DATA_CHATS	true
DATABASE_SAVE_DATA_CONTACTS	true
DATABASE_SAVE_DATA_HISTORIC	true
DATABASE_SAVE_DATA_INSTANCE	true
DATABASE_SAVE_DATA_LABELS	true
DATABASE_SAVE_DATA_NEW_MESSAGE	true
DATABASE_SAVE_IS_ON_WHATSAPP	true
DATABASE_SAVE_IS_ON_WHATSAPP_DAYS	7
DATABASE_SAVE_MESSAGE_UPDATE	true
DEL_INSTANCE	false
DOCKER_ENV	true
EVENT_EMITTER_MAX_LISTENERS	50
LANGUAGE	en
LOG_BAILEYS	error
LOG_COLOR	true
LOG_LEVEL	ERROR,WARN,DEBUG,INFO,LOG,VERBOSE,DARK,WEBHOOKS,WEBSOCKET
NODE_VERSION	20.18.2
PATH	/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PORT	8080
QRCODE_LIMIT	30
SENTRY_DSN	
SERVER_PORT	8080
SERVER_TYPE	http
SERVER_URL	https://evolutionapi.optivoo.com/
TZ	America/Sao_Paulo
WEBHOOK_EVENTS_CALL	true
WEBHOOK_EVENTS_CHATS_DELETE	true
WEBHOOK_EVENTS_CHATS_SET	true
WEBHOOK_EVENTS_CHATS_UPDATE	true
WEBHOOK_EVENTS_CHATS_UPSERT	true
WEBHOOK_EVENTS_CONNECTION_UPDATE	true
WEBHOOK_EVENTS_CONTACTS_SET	true
WEBHOOK_EVENTS_CONTACTS_UPDATE	true
WEBHOOK_EVENTS_CONTACTS_UPSERT	true
WEBHOOK_EVENTS_GROUP_PARTICIPANTS_UPDATE	true
WEBHOOK_EVENTS_GROUPS_UPDATE	true
WEBHOOK_EVENTS_GROUPS_UPSERT	true
WEBHOOK_EVENTS_LABELS_ASSOCIATION	true
WEBHOOK_EVENTS_LABELS_EDIT	true
WEBHOOK_EVENTS_MESSAGES_DELETE	true
WEBHOOK_EVENTS_MESSAGES_EDITED	true
WEBHOOK_EVENTS_MESSAGES_SET	true
WEBHOOK_EVENTS_MESSAGES_UPDATE	true
WEBHOOK_EVENTS_MESSAGES_UPSERT	true
WEBHOOK_EVENTS_PRESENCE_UPDATE	true
WEBHOOK_EVENTS_QRCODE_UPDATED	true
WEBHOOK_EVENTS_SEND_MESSAGE	true
WEBHOOK_GLOBAL_ENABLED	false
YARN_VERSION	1.22.22
Labels	
com.docker.compose.config-hash	5b62503ebbcd88311a9127b6f353a8843d4f113b95921191043bbdf5c37bf3b3
com.docker.compose.container-number	1
com.docker.compose.depends_on	evolution-api-db:service_started:false,evolution-api-redis:service_started:false
com.docker.compose.image	sha256:50b15c648e90b09323ef49cf6371754b0c698fb1be38c54ff4e02db68bc648d0
com.docker.compose.oneoff	False
com.docker.compose.project	workspace
com.docker.compose.project.config_files	/home/optivoo/workspace/migrated-services.yml
com.docker.compose.project.environment_file	/home/optivoo/workspace/.env
com.docker.compose.project.working_dir	/home/optivoo/workspace
com.docker.compose.replace	evolution-api
com.docker.compose.service	evolution-api
com.docker.compose.version	2.39.2
org.opencontainers.image.created	2025-02-03T14:53:15.025Z
org.opencontainers.image.description	Evolution API is an open-source WhatsApp integration API
org.opencontainers.image.licenses	NOASSERTION
org.opencontainers.image.revision	427c99499394d3894e4b065626323c45e91022e4
org.opencontainers.image.source	https://github.com/EvolutionAPI/evolution-api
org.opencontainers.image.title	evolution-api
org.opencontainers.image.url	https://github.com/EvolutionAPI/evolution-api
org.opencontainers.image.version	latest
traefik.docker.network	traefik
traefik.enable	true
traefik.http.routers.evolution-http.entrypoints	web
traefik.http.routers.evolution-http.middlewares	redirect-https@file
traefik.http.routers.evolution-http.rule	Host(`evolutionapi.optivoo.com`)
traefik.http.routers.evolution.entrypoints	websecure
traefik.http.routers.evolution.middlewares	default-websecure@file
traefik.http.routers.evolution.rule	Host(`evolutionapi.optivoo.com`)
traefik.http.routers.evolution.tls.certresolver	cf
traefik.http.services.evolution.loadbalancer.server.port	8080
Restart policies	
Name	
Unless Stopped
Volumes
Host/volume	Path in container
n8n_evolution-api_instances	/evolution/instances
Connected Networks
Search...
Join a network
Select a network

Network
IP Address
Gateway
MAC Address
Actions
traefik	172.18.0.5	172.18.0.1	56:46:f5:b8:41:eb	
workspace_evolution-internal	172.19.0.4	172.19.0.1	86:16:f5:2e:d4:b2	
Items per page
10
