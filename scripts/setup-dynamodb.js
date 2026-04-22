// Run this script to create the DynamoDB tables in your local NoSQL Workbench
// Execute with: node scripts/setup-dynamodb.js

import { DynamoDBClient, CreateTableCommand, ListTablesCommand } from "@aws-sdk/client-dynamodb"

const client = new DynamoDBClient({
  region: "local",
  endpoint: process.env.DYNAMODB_ENDPOINT || "http://localhost:8000",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "local",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "local",
  },
})

async function createTables() {
  // Check existing tables
  const existingTables = await client.send(new ListTablesCommand({}))
  console.log("Existing tables:", existingTables.TableNames)

  // Create ChatSessions table
  if (!existingTables.TableNames?.includes("ChatSessions")) {
    try {
      await client.send(
        new CreateTableCommand({
          TableName: "ChatSessions",
          KeySchema: [{ AttributeName: "sessionId", KeyType: "HASH" }],
          AttributeDefinitions: [
            { AttributeName: "sessionId", AttributeType: "S" },
          ],
          BillingMode: "PAY_PER_REQUEST",
        })
      )
      console.log("Created ChatSessions table")
    } catch (error) {
      console.error("Error creating ChatSessions:", error.message)
    }
  } else {
    console.log("ChatSessions table already exists")
  }

  // Create ChatMessages table
  if (!existingTables.TableNames?.includes("ChatMessages")) {
    try {
      await client.send(
        new CreateTableCommand({
          TableName: "ChatMessages",
          KeySchema: [
            { AttributeName: "sessionId", KeyType: "HASH" },
            { AttributeName: "messageId", KeyType: "RANGE" },
          ],
          AttributeDefinitions: [
            { AttributeName: "sessionId", AttributeType: "S" },
            { AttributeName: "messageId", AttributeType: "S" },
          ],
          BillingMode: "PAY_PER_REQUEST",
        })
      )
      console.log("Created ChatMessages table")
    } catch (error) {
      console.error("Error creating ChatMessages:", error.message)
    }
  } else {
    console.log("ChatMessages table already exists")
  }

  console.log("\nSetup complete! Tables are ready.")
}

createTables().catch(console.error)
