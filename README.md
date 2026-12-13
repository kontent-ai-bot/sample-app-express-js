> [!Warning]
> Deprecation Notice: This repository is no longer maintained.

> [!IMPORTANT]
> This sample app relies on the Dancing Goat project, which is no longer available for creation in Kontent.ai.
>
> If you still wish to use this project, you can import the Dancing Goat project using the [Data Ops](https://github.com/kontent-ai/data-ops) tool by following the instructions provided in our [Dancing Goat repository](https://github.com/kontent-ai-bot/dancing-goat).

# Kontent sample Express.js web application

[![Stack Overflow](https://img.shields.io/badge/Stack%20Overflow-ASK%20NOW-FE7A16.svg?logo=stackoverflow&logoColor=white)](https://stackoverflow.com/tags/kontent-ai)
[![Discord](https://img.shields.io/discord/821885171984891914?label=Discord&logo=Discord&logoColor=white)](https://discord.gg/SKCxwPtevJ)

This is an Express application meant for use with the Dancing Goat sample project within Kontent.ai. This fully featured project contains marketing content for Dancing Goat – an imaginary chain of coffee shops. If you don't have your own Sample Project, any admin of a Kontent.ai subscription [can generate one](https://app.kontent.ai/sample-project-generator).

You can read more about our [JavaScript SDKs](https://github.com/kontent-ai/delivery-sdk-js)

## Setup

1. Clone the repository
1. Create a `.env` file on the root and set the `projectId` variable to your sample project's Project ID:

   - _You can use `env.example` as a template for the `.env` file_

   ```sh
   projectId=<your project ID>
   ```

1. Run the following commands:

   ```sh
   npm install
   npm start
   ```

The application will then be available at localhost:3000 (configurable in /bin/www).

:warning: Due to the optional webhook integration, we've hard-coded the language codes available to the application in [app.js](./app.js#L12). If necessary, you can update the languages there to match the code names in Kontent:

```js
const supportedLangs = ["en-US", "es-ES"];
const languageNames = ["English", "Spanish"];
```

The first language in the list will be used as the default language for the application.

## Deployment

Every pull request and every push to `master` runs a CI check first. The check installs dependencies, runs `npm run lint`, and runs `npm run smoke`, which boots the server and verifies that `/` redirects to the default language, that static assets are served, and that the Netlify function handler responds. A change that breaks the site fails the check before anything is deployed.

If Netlify is configured (see below), the same workflow then deploys automatically:

- Push to `master`: production deployment to Netlify.
- Pull request: preview deployment to Netlify. The deploy URL is recorded in the workflow run summary.

The deployment itself is defined in the repository: [netlify.toml](./netlify.toml) publishes `public/` and sends all other requests to the Express app packaged as a Netlify function in [netlify/functions/express.js](./netlify/functions/express.js).

### One-time Netlify setup

1. Create a site in [Netlify](https://app.netlify.com) (for example with `netlify sites:create`, or "Add new site" in the Netlify UI) and note its site ID. The build settings come from `netlify.toml`, so no build or publish settings need to be entered manually.
1. Choose one deployment method, not both (using both would create duplicate deployments):
   - **GitHub Actions (implemented in [.github/workflows/ci.yml](./.github/workflows/ci.yml))**: create a Netlify user auth token and add two repository secrets in GitHub under Settings > Secrets and variables > Actions: `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID`. Without these secrets the deploy step is skipped with a warning, and only the CI check runs. Pull requests from forks never receive secrets, so they get the CI check without a preview deployment.
   - **Netlify Git integration**: connect the repository to the Netlify site in the Netlify UI instead, and remove the deploy job from the workflow. Netlify then builds production deployments from `master` and preview deployments for pull requests on its own.
1. Set environment variables for the site in the Netlify UI (Site configuration > Environment variables). `projectId` is required, using the same value as in your local `.env` file. The remaining variables from [.env.example](./.env.example) (Algolia, translation, webhooks, push notifications) are optional. `dbPath` defaults to `/tmp/subs.sqlite` in `netlify.toml` because Netlify functions have an ephemeral filesystem; push subscriptions therefore do not persist between function instances, while the rest of the site works as deployed.

You can run the same check locally before pushing:

```sh
npm ci
npm run lint
npm run smoke
```

## Algolia Search Integration

You can test [Algolia](https://www.algolia.com) search functionality on the project's Article content types. Register for an account on Algolia and copy the **App ID** and **Admin API key** from the **API Keys** tab and set the variables in `.env`. Also create an `indexName` with any name you'd like:

```sh
algoliaKey=<key>
algoliaApp=<app name>
indexName=dancing_goat
```

The application will automatically create, configure, and populate a search index when you visit the **/algolia** route. It will redirect you to the home page when finished, and you should immediately be able to search for articles using the search bar.

To check out the code used to create the index, see [app.js](./app.js#L61):

```js
//generate Algolia index
app.use('/:lang/algolia', function (req, res, next) {
  let client = algoliasearch(process.env.algoliaApp, process.env.algoliaKey);
  let index = client.initIndex(process.env.indexName);
  //etc...
}
```

To view the search functionality, see [/routes/search.js](/routes/search.js).

## Automatic content translation

There is a `/webhook` route that you can use with [workflow webhooks](https://docs.kontent.ai/tutorials/develop-apps/integrate/using-webhooks-for-automatic-updates) to automatically submit an English language variant to [Microsoft's Translator Text Cognitive Service](https://docs.microsoft.com/en-us/azure/cognitive-services/translator/translator-info-overview), translate the variant into other supported languages, and create new language variants in Kontent.

At the moment, this integration only works if you are using 4-letter language code names in Kontent.ai (e.g. "es-es"). The application's supported languages can be modified in [app.js](./app.js#L12).

First, you need to [create an Azure Cognitive Services account](https://docs.microsoft.com/en-us/azure/cognitive-services/cognitive-services-apis-create-account) for the Translator Text service. Then, add `Key 1` from the **Keys** tab to `.env`:

```sh
translationKey=<key>
```

Depending on how your translation service is configured in Azure, you may also need to add the service's region to the `.env`, e.g.:

```sh
translationRegion=westus2
```

If you are running the project locally, you can still test webhooks using [ngrok](https://ngrok.com/) (or a similar program). To use ngrok, follow their [setup guide](https://ngrok.com/docs/getting-started) and in **step 4** use the port number the Express application will run on (3000 by default). When you're done running ngrok, you should see something like the following:

![ngrok](/assets/ngrok-sample.png)

Copy the URL from the **Forwarding** section and paste it into a new Kontent.ai webhook's **URL address** with the /webhook path appended:

![webhook](/assets/webhook.png)

While you're there, add a workflow step to **Workflow steps of content items to watch** and remove any other events. This is the workflow step that will trigger the webhook, once any language variant is placed in that step.

Also, copy the **Secret** and add it to `.env`, then grab the Content Management API key from the **API keys** tab:

```sh
contentManagementKey=<CM API key>
webhookSecret=<secret>
```

> ℹ The translation process is prepared to translate only `article` items.

Run your Express application, then move an English language variant into the workflow step you selected in the webhook. You should see some debugging information in the console when the webhook is consumed, then you will find your new language variants in the **Draft** step! 

## Sending push notifications

This application can also send push notifications to visitors whenever a content item in Kontent.ai is published. You can read [this blog post](https://kontent.ai/blog/sending-push-notifications-from-kontent) to read more about how it works and how to set it up from scratch.

To start, you need to create a new content type in Kontent.ai with the codename "push_notification" and the following elements:

- **title**: Text
- **body**: Text
- **icon**: Asset
- **vibrate**: Multiple choice (checkbox with single value "Yes")
- **url**: Text

Next, go to the **Project settings > Webhooks** page in Kontent.ai and create a new webhook. We want to send push notifications whenever an item of our _push_notification_ type is published, so select "Publish" from the **Content item events to watch** drop-down.

![push webhook](./assets/pushnotifications-webhook.png)

For the **URL address**, use the /push endpoint, e.g. `https://mysite.com/push`. You can also run the project locally as in the [Automatic content translation](#automatic-content-translation) section and enter the ngrok URL with /push at the end.

> **NOTE:** Management API webhook triggers are supported as well. Use /push_cm endpoint instead.

Copy the **Secret** and add it to `.env` with the "pushSecret" key:

```sh
pushSecret=<secret>
```

Save the webhook. Open up a **Command prompt** and install `web-push` then generate VAPID keys for the project:

```sh
npm i web-push -g
web-push generate-vapid-keys
```

Copy the Public and Private key to the `.env` file:

```sh
vapidPublicKey=<public key>
vapidPrivateKey=<private key>
```

Also add the Public key to the top of `/public/scripts/client.js`:

```js
const publicVapidKey = "<public key>";
```

The application uses SQLite database to store push notification subscriptions. Make sure to specify dbPath in the `.env` file, e.g.:

```js
const dbPath = subs.sqlite;
```

The database will be created automatically on first subscribe attempt.

You're ready to test the notification now! Make sure to access your site via _https_; push notifications will not work over insecure connections. When you access the site, your browser will prompt you to accept notifications from the website. Accept it, and you should see a successful POST to `/subscribe` in the browser's Network tab.

Now that you're subscribed, head over to Kontent.ai and create a new content item using the _push_notification_ content type. When you publish it, the webhook will shortly trigger and a notification will appear on your desktop:

![push demo](./assets/pushnotifications-demo.gif)

### Documentation

Read full documentation and code samples for the [JavaScript Delivery SDK](https://github.com/kontent-ai/delivery-sdk-js).

## Feedback & Contributing

Check out the [contributing](./CONTRIBUTING.md) page to see the best places to file issues, start discussions, and begin contributing.
