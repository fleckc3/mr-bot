import { GitlabMrEvent } from "../types/gitlab.types";
import { MessageHistoryResponse } from "../types/slack.types";

export async function fetchMessageTs(mrData: GitlabMrEvent, slackClient: any) {
  const chatHistory: MessageHistoryResponse =
    await slackClient.conversations.history({
      channel: process.env.SLACK_CHANNEL_ID || "",
      limit: 60,
    });

  let messages;
  if (chatHistory.messages) {
    messages = chatHistory.messages.filter(
      (msg) => msg.text === "MR_MAIN_MESSAGE"
    );
  }
  const mainMessages = messages?.filter((m) => m.text === "MR_MAIN_MESSAGE");
  const messageToUpdate = mainMessages?.find(
    (msg) =>
      Array.isArray(msg.blocks) &&
      msg.blocks.some(
        (block: any) =>
          block.type === "header" &&
          block.block_id === mrData.object_attributes.source_branch
      )
  );
  return messageToUpdate?.ts;
}