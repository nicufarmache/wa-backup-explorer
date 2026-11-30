ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-alpine AS build_image

WORKDIR /usr/src/app

RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run febuild && npm prune --omit=dev

FROM node:${NODE_VERSION}-alpine

ENV NODE_ENV=production

WORKDIR /usr/src/app

# Install wa-crypt-tools (version with working --no-mem argument)
RUN apk add --no-cache git python3 py3-pip pipx \
  && ln -sf python3 /usr/bin/python \
  && pipx install git+https://github.com/ElDavoo/wa-crypt-tools.git@e2fe32fde00a556155697a7f05eae3b5dd2dc079

COPY --from=build_image /usr/src/app/package*.json ./
COPY --from=build_image /usr/src/app/node_modules ./node_modules
COPY --from=build_image /usr/src/app/src ./src
COPY --from=build_image /usr/src/app/frontend/dist ./frontend/dist
COPY --from=build_image /usr/src/app/dockerstartup.sh ./dockerstartup.sh

EXPOSE 3000

ENTRYPOINT ["/bin/sh"]
CMD ["./dockerstartup.sh"]
