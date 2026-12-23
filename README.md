# Route Social

A React and Vite client for the Route Posts API. The feed uses TanStack Query for loading and cache invalidation.

## Run locally

Install dependencies with `npm install`, then start the development server with `npm run dev`. Open the local URL printed in the terminal. Use `npm run build` to produce a production build.

## Features

Sign up, sign in, view the feed and post details, create, edit and delete posts and comments, view the current profile and change the password. Post and comment creation accept optional images. Edit and delete are shown for content belonging to the signed-in user.

## API

The client uses `https://route-posts.routemisr.com` and a bearer token kept in session storage for the current browser tab. Signing out removes it. API documentation: https://route-posts.routemisr.com/

## Verification

The production build and the sign-in error path were checked. Authenticated flows require a Route Posts account for end-to-end verification.