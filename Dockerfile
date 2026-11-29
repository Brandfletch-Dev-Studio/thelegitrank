FROM node:24-alpine
WORKDIR /app
COPY server.js db.js views.js i18n.js seo.js blog.js affiliate.js publish.js engage.js ./
COPY public ./public
ENV NODE_ENV=production
EXPOSE 80
CMD ["node", "server.js"]
