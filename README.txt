AVOLOGY WEBSITE: SETUP

1. Publish
   Upload everything in this folder to your hosting. The start page is index.html.

2. AI chat (needs hosting with PHP and cURL)
   a. Create an API key in the Claude Console: https://platform.claude.com
      API usage is billed to that account, so set a spending limit there.
   b. Open chat/config.php on the server and paste the key into api_key.
   c. Edit chat/knowledge.txt to change what the assistant knows.
   Until a key is added, the chat answers from the website's own content.
   Never put the key in a .js or .html file, where visitors can read it.

3. Forms, social links and client videos
   Edit the settings at the top of assets/js/main.js.

4. Images and video
   Banner images:   assets/images/banners (1920 x 860 px JPG, keep the file names)
   Other images:    assets/images
   Homepage video:  assets/video/hero.mp4
   To show the video in its original colors, delete the ".hero::before" rule and the
   "filter" value of ".hv" in assets/css/style.css.
