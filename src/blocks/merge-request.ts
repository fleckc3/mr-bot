import { User } from '../types/slack.types';

export function createMergeRequestMessage(
    header: string,
    authors: User[],
    jiraLink: string,
    jira: string,
    source_branch: string,
    reviewers: (User | { type: string; text: string })[],
    requiredApprovals: number,
    approvalsLeft: number,
    isDraft?: boolean,
) {
    return {
        blocks: [
            {
                type: 'header',
                block_id: source_branch,
                text: {
                    type: 'plain_text',
                    text: isDraft
                        ? ':construction: :construction: :construction: DRAFT! :construction: :construction: :construction:'
                        : ':redalert: Please Review :arrow_heading_down:',
                    emoji: true,
                },
            },
            {
                type: 'section',
                text: {
                    type: 'mrkdwn',
                    text: `:gitlab:   GitLab:  *${header}*\n\n`,
                },
            },
            {
                type: 'rich_text',
                elements: [
                    {
                        type: 'rich_text_section',
                        elements: [
                            {
                                type: 'emoji',
                                name: 'technologist',
                                unicode: '1f9d1-200d-1f4bb',
                            },
                            { type: 'text', text: '  ' },
                            { type: 'text', text: 'Author(s):  ' },
                            ...authors,
                            { type: 'text', text: '\n\n' },
                        ],
                    },
                ],
            },
            {
                type: 'rich_text',
                elements: [
                    {
                        type: 'rich_text_section',
                        elements: [
                            {
                                type: 'emoji',
                                name: 'jira-arrow',
                            },
                            { type: 'text', text: '   ' },
                            { type: 'text', text: 'Jira:  ' },
                            jira !== 'Not found'
                                ? {
                                      type: 'link',
                                      url: jiraLink,
                                      text: jira,
                                  }
                                : { type: 'text', text: 'Not found' },
                            { type: 'text', text: '\n\n' },
                        ],
                    },
                ],
            },
            {
                type: 'rich_text',
                elements: [
                    {
                        type: 'rich_text_section',
                        elements: [
                            { type: 'emoji', name: 'checking' },
                            { type: 'text', text: '   ' },
                            { type: 'text', text: 'Reviewer(s):  ' },
                            ...reviewers,
                            { type: 'text', text: '\n\n' },
                        ],
                    },
                ],
            },
            buildApprovalRichText(requiredApprovals, approvalsLeft),
            {
                type: 'divider',
            },
            {
                type: 'divider',
            },
            {
                type: 'divider',
            },
        ],
    };
}

function buildApprovalRichText(requiredApprovals: number, approvalsLeft: number) {
    const approved = requiredApprovals - approvalsLeft;
    const leftToApprove = approved === 0 ? requiredApprovals : approvalsLeft;

    const elements: any = [
        { type: 'emoji', name: 'code-review' },
        { type: 'text', text: '\u200B   Approval(s):  ' },
    ];

    // Add the approved checkmarks
    for (let i = 0; i < approved; i++) {
        elements.push({
            type: 'emoji',
            name: 'white_check_mark',
            unicode: '2705',
        });
        elements.push({
            type: 'text',
            text: ' ',
        });
    }

    // Add the remaining ballot boxes
    for (let i = 0; i < leftToApprove; i++) {
        elements.push({
            type: 'emoji',
            name: 'ballot_box_with_check',
            unicode: '2611-fe0f',
        });
        elements.push({
            type: 'text',
            text: ' ',
        });
    }

    // Add final line break
    elements.push({ type: 'text', text: '\n\n' });

    return {
        type: 'rich_text',
        elements: [
            {
                type: 'rich_text_section',
                elements: elements,
            },
        ],
    };
}
