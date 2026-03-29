import {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';

import * as Reviews from './operations/Reviews.operation';
import * as Answers from './operations/Answers.operation';
import * as Products from './operations/Products.operation';
import * as Analytics from './operations/Analytics.operation';

export class OzonAdvanced implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Ozon Advanced',
		name: 'ozonAdvanced',
		group: ['marketplaces'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: 'Работа с Ozon Seller API: отзывы, товары, аналитика',
		defaults: {
			name: 'Ozon Advanced',
		},
		icon: 'file:ozon.svg',
		credentials: [
			{
				name: 'ozonApi',
				required: true,
			},
		],
		requestDefaults: {
			baseURL: 'https://api-seller.ozon.ru',
			headers: {
				'Accept': 'application/json',
				'Content-Type': 'application/json',
			},
		},
		inputs: ['main'],
		outputs: ['main'],
		properties: [
			{
				displayName: 'Ресурс',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Отзывы', value: 'reviews' },
					{ name: 'Ответы', value: 'answers' },
					{ name: 'Товары', value: 'products' },
					{ name: 'Аналитика', value: 'analytics' },
				],
				default: 'reviews',
			},
			// Operations will be displayed based on the selected resource
			...Reviews.operations,
			...Answers.operations,
			...Products.operations,
			...Analytics.operations,

			// Fields for each operation will be displayed based on the selected operation
			...Reviews.fields,
			...Answers.fields,
			...Products.fields,
			...Analytics.fields,
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		let returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i, 'reviews') as string;
				const operation = this.getNodeParameter('operation', i, '') as string;
				let responseData: object[] = [];

				if (resource === 'reviews') {
					if (operation === 'getNewReviews') {
						responseData = await Reviews.getNewReviews.call(this, i);
					} else if (operation === 'getReviewById') {
						responseData = await Reviews.getReviewById.call(this, i);
					}
				} else if (resource === 'answers') {
					if (operation === 'postAnswer') {
						responseData = await Answers.postAnswer.call(this, i);
					}
				} else if (resource === 'products') {
					if (operation === 'getProductInfo') {
						responseData = await Products.getProductInfo.call(this, i);
					}
				} else if (resource === 'analytics') {
					if (operation === 'getReviewStatsBySku') {
						responseData = await Analytics.getReviewStatsBySku.call(this, i);
					}
				}

				const executionData = this.helpers.constructExecutionMetaData(
					this.helpers.returnJsonArray(responseData),
					{ itemData: { item: i } },
				);
				returnData.push(...executionData);

			} catch (error) {
				if (this.continueOnFail()) {
					const executionError = this.helpers.constructExecutionMetaData(
						{ json: items[i].json, error, pairedItem: i },
						{ itemData: { item: i } },
					);
					returnData.push(...executionError);
				} else {
					if (error.context) error.context.itemIndex = i;
					throw error;
				}
			}
		}

		return this.prepareOutputData(returnData);
	}
}