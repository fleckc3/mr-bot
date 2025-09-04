import { fetchMessageTs } from "./controllers/slack.controller";
import { GitlabMrEvent } from "./types/gitlab.types";
import { createSlackMrMessage } from "./utils/slack.formatters";
import "dotenv/config";
import express from "express";
import { WebClient } from "@slack/web-api";

const app = express();
const port = Number(process.env.PORT) || 3000;

// Middleware parse json
app.use(express.json());

// Initialize the Slack Web API client
const slackClient = new WebClient(process.env.SLACK_BOT_TOKEN);

/**
 * GitLab webhook endpoint.
 * This endpoint will receive events from GitLab.
 */
app.post(
  "/gitlab-webhook",
  async (req: { body: any }, res: { sendStatus: (arg0: number) => void }) => {
    const mrData: GitlabMrEvent = req.body;
    const mrAction = mrData.object_attributes.action;
    const labels = mrData.object_attributes.labels;
    const isReadyToReview =
      labels.every((l) => l.title !== "DRAFT") &&
      labels.some((l) => l.title === "InsightsUI");
    const isDraft =
      labels.some((l) => l.title === "DRAFT") &&
      labels.some((l) => l.title === "InsightsUI");

    const isOpenReopen = mrAction === "open" || mrAction === "reopen";
    const isClosedOrMerged = mrAction === "close" || mrAction === "merge";

    // IF: New Insights MR without draft label
    if (
      mrData.object_kind === "merge_request" &&
      isOpenReopen &&
      isReadyToReview
    ) {
      try {
        // Send message to Slack
        const { slackMessage } = await createSlackMrMessage(mrData);
        await slackClient.chat.postMessage(slackMessage);
      } catch (error) {
        console.error("Error posting to Slack:", error);
      }
    }

    // IF: Update to existing MR message i.e. metadata and approval updates
    if (mrData.object_kind === "merge_request" && mrAction === "update") {
      try {
        const messageTS = await fetchMessageTs(mrData, slackClient);
        const { slackMessage } = await createSlackMrMessage(mrData, isDraft);
        await slackClient.chat.update({
          ts: messageTS || "",
          ...slackMessage,
        });
      } catch (error) {
        console.error("Error posting to Slack:", error);
      }
    }

    // IF: The MR has been merged or closed, delete the message from the channel
    if (mrData.object_kind === "merge_request" && isClosedOrMerged) {
      try {
        const messageTs = await fetchMessageTs(mrData, slackClient);
        await slackClient.chat.delete({
          channel: process.env.SLACK_CHANNEL_ID || "",
          ts: messageTs || '',
        });
      } catch (error) {
        console.error("Error posting to Slack:", error);
      }
    }

    // Always respond to GitLab quickly to acknowledge receipt.
    res.sendStatus(200);
  }
);

app.listen(port, "0.0.0.0", () => {
  console.log(`Server is running on port ${port}`);
});
