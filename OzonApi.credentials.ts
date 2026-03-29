import {
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class OzonApi implements ICredentialType {
	name = 'ozonApi';
	displayName = 'Ozon API';
	documentationUrl = 'https://docs.ozon.ru/api/seller';
	properties: INodeProperties[] = [
		{
			displayName: 'Client ID',
			name: 'clientId',
			type: 'string',
			default: '',
			required: true,
			description: 'Вставьте Client ID продавца Ozon',
		},
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Вставьте API-ключ продавца Ozon',
		},
	];
}