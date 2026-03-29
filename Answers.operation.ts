import {
	IExecuteFunctions,
	INodeProperties,
} from 'n8n-workflow';

export const operations: INodeProperties[] = [
	{
		displayName: 'Операция',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['answers'],
			},
		},
		options: [
			{
				name: 'Опубликовать ответ',
				value: 'postAnswer',
				action: 'Опубликовать ответ на отзыв',
				description: 'Отправляет ответ на отзыв или вопрос',
			},
		],
		default: 'postAnswer',
	},
];

export const fields: INodeProperties[] = [
	{
		displayName: 'ID Отзыва',
		name: 'reviewId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: { show: { resource: ['answers'], operation: ['postAnswer'] } },
		description: 'ID отзыва, на который нужно ответить',
	},
	{
		displayName: 'Текст ответа',
		name: 'answerText',
		type: 'string',
		typeOptions: { rows: 4 },
		default: '',
		required: true,
		displayOptions: { show: { resource: ['answers'], operation: ['postAnswer'] } },
		description: 'Текст, который будет опубликован в качестве ответа',
	},
];

export async function postAnswer(this: IExecuteFunctions, index: number) {
	const reviewId = this.getNodeParameter('reviewId', index) as string;
	const answerText = this.getNodeParameter('answerText', index) as string;

	const body = {
		review_id: reviewId,
		text: answerText,
	};

	const response = await this.helpers.requestWithAuthentication.call(this, 'ozonApi', {
		method: 'POST',
		url: '/v1/review/comment/create',
		body,
	});

	// Return a structured success object, consistent with other operations
	return [{
		success: response.result === 'ok',
		reviewId: reviewId,
		response: response,
	}];
}