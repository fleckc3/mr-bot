import { createMergeRequestMessage } from "../blocks/merge-request";
import { userMap } from "../constants/users.dict";
import { fetchApprovals } from "../controllers/gitlab.controller";
import { GitlabMrEvent } from "../types/gitlab.types";
import { User } from "../types/slack.types";

const jiraRegex = /^(KXI-\d+)/;

export async function createSlackMrMessage(
  mrData: GitlabMrEvent,
  isDraft?: boolean
) {
  const { url, title, source_branch } = mrData.object_attributes;
  const { reviewers, assignees } = mrData;

  // format header and authors
  const header = `<${url}|${title}>`;
  const authors = assignees.map((a) => ({
    type: "user",
    user_id: userMap[a.username],
  }));

  // format jira link
  let jira = "Not found";
  const parsedJiraTicket = source_branch.match(jiraRegex);
  if (parsedJiraTicket) {
    jira = parsedJiraTicket[1];
  }
  const jiraLink = `https://kxl.atlassian.net/browse/${jira}`;

  // format reviewers list for slack message
  const assignedReviewers = reviewers.flatMap(
    (r: { username: string }, idx: number) => {
      const arr: (User | { type: string; text: string })[] = [
        { type: "user", user_id: userMap[r.username] },
      ];
      // Only add space after, if not the last reviewer
      if (idx < reviewers.length - 1) {
        arr.push({ type: "text", text: "  " });
      }
      return arr;
    }
  );

  // Fetch MR approval state from gitlab
  let requiredApprovals = 0;
  let approvalsLeft = 0;
  const approvals = await fetchApprovals(
    mrData.project.id,
    mrData.object_attributes.iid
  );
  requiredApprovals = approvals.required;
  approvalsLeft = approvals.left;

  // create slack message content
  const slackMessage = {
    channel: process.env.SLACK_CHANNEL_ID || "",
    text: "MR_MAIN_MESSAGE",
    unfurl_links: false,
    unfurl_media: false,

    ...createMergeRequestMessage(
      header,
      authors,
      jiraLink,
      jira,
      source_branch,
      assignedReviewers,
      requiredApprovals,
      approvalsLeft,
      isDraft
    ),
  };
  return { slackMessage };
}
