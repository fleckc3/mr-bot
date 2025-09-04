export async function fetchApprovals(projectId: number, mrId: number) {
  let required = 0;
  let left = 0;
  try {
    const url = `https://gitlab.com/api/v4/projects/${projectId}/merge_requests/${mrId}/approvals`;

    const approvalRes = await fetch(url, {
      headers: {
        "PRIVATE-TOKEN": `${process.env.GITLAB_PERSONAL_ACCESS_TOKEN}`,
      },
    });

    const approvalData = await approvalRes.json();
    required = approvalData.approvals_required;
    left = approvalData.approvals_left;
  } catch (error) {
    console.log(error);
  }
  return { required, left };
}