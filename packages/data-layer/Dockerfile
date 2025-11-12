FROM cubejs/cube:latest

WORKDIR /cube/conf

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy schema and source files
COPY schema ./schema
COPY src ./src

EXPOSE 4000

CMD ["cubejs", "server"]
