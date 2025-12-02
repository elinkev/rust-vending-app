1) This app lets you easily see whats being sold for what on specified rust servers
2) Server configuration is defined in backend/server-list.json
3) First create rustplus.config.json file by running `npm run fcm-register` from root dir, this will open a chrome tab and you will have to sign in with steam to rust companion
4) Then get the server details by:
    - running `npm run fcm-listen` from root dir
    - connecting to server, pressing F1 -> Session -> Pairing -> Resend pair
    - edit server-list.json manually with details from fcm response