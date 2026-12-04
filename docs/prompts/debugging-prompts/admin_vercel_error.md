# CIIT Admin Cannot Login on Vercel Deployment

When I deployed the latest Git branch, I head to `ciit-virtual-campus-tour.vercel.app/admin/login` and tried to login with the correct credentials (username and password) that is connected to `STORAGE_MONGO_URI` by Vercel. But it turns out there are errors appeared in the inspect element console. Here are the errors that appeared:

## UI Errors:

- `Unexpected token 'T', "The page c"... is not valid JSON`
- `JSON.parse: unexpected character at line 1 column 1 of the JSON data`

## `Failed to load resource: the server responded with a status of 404 ()`

`/api/admin/login:1`

### Explanation

#### Understanding the problem

This error occurs when the web browser requests a specific resource (such as an image, JavaScript file, CSS stylesheet, font, or API endpoint) but the server cannot find it at the specified URL.

The 404 (Not Found) status code is a standard HTTP response indicating that the server is reachable and active, but the particular file or path requested does not exist or has been moved. Common reasons include:

Incorrect File Path: A typo in the URL or an incorrect relative path (e.g., src="js/app.js" vs /js/app.js).
Missing File: The file was never uploaded to the server, or it was deleted/renamed.
Case Sensitivity: On Linux-based servers, Image.png and image.png are different files. If your code uses the wrong casing, the server will return a 404.
Build/Deployment Issues: The asset was not included in the production build folder or the server configuration (like Nginx or Apache) is not correctly routing requests to the assets.
How to verify
Check the Network Tab: Open DevTools, go to the Network tab, and reload the page. Look for the row highlighted in red with a status of 404.
Inspect the Request URL: Click on the failed request. In the Headers sub-tab, verify the Request URL. Copy and paste this URL into a new browser tab to see if it loads independently.
Find the Initiator: Look at the Initiator column in the Network tab. This tells you exactly which line of code (HTML tag, CSS url(), or JS fetch) triggered the request.
Suggested fix
The fix depends on where the error originates.

1. Fix incorrect paths in HTML/CSS
   If the file exists but is in the wrong place, update the path. Use root-relative paths (starting with /) to ensure they work on all pages regardless of folder nesting.

```HTML
<!-- INCORRECT: Relative path might fail on subpages -->
<img src="assets/logo.png">

<!-- CORRECT: Root-relative path starts from the domain root -->
<img src="/assets/logo.png">
```

2. Handle Case Sensitivity
   Ensure the filename in your code exactly matches the filename on the server's filesystem.

```CSS
/* If the file is 'Background.jpg' it must match exactly */
.hero {
  background-image: url('/images/Background.jpg');
}
```

3. Update Build Configurations
   If you are using a framework (like React, Vue, or Vite) and assets are missing in production, ensure your public path is set correctly in your config file (e.g., vite.config.js or vue.config.js).

```JavaScript
// Example for Vite: Ensure the base path is correct for your hosting environment
export default {
  base: '/my-subfolder/', // Only if your site is not at the root domain
}
```

4. Check Server Routing (SPA)
   If you get 404s when refreshing a Single Page Application (SPA), your server needs to be configured to redirect all requests to index.html.

Summary
404 means the server is working, but the file is missing at that specific URL.
Verify the full Request URL and the "Initiator" in the DevTools Network tab.
Fix by correcting typos, ensuring correct file casing, using root-relative paths, or adjusting server routing.
Data used to understand this message

---

## `POST https://ciit-virtual-campus-tour.vercel.app/api/admin/login 404 (Not Found)`

`index-CNVVJ8ro.js:509`

### Explanation

#### Understanding the problem

The `404 (Not Found)` error indicates that the browser successfully sent a `POST` request to `https://ciit-virtual-campus-tour.vercel.app/api/admin/login`, but the server (Vercel) could not find a resource or API route at that specific path.

Since the application is hosted on Vercel, this usually happens for one of three reasons:

- **Missing File:** The API route file (e.g., `api/admin/login.ts` or `api/admin/login/route.ts`) does not exist in the project structure.
- **Incorrect Directory:** The file is located outside the required `api/` directory (or the `app/api/` directory if using Next.js App Router).
- **Case Sensitivity:** The filename on the server might have different casing than the URL (e.g., `Login.ts` vs `login`).

### How to verify

- **Check Local Directory:** Ensure your project has a file at `/api/admin/login.js` (or `.ts`, or `/api/admin/login/route.ts`).
- **Check Deployment:** Log in to the Vercel Dashboard, go to your project, click on the **Functions** tab, and verify if `api/admin/login` is listed as an active serverless function.
- **Test with GET:** Try navigating to `https://ciit-virtual-campus-tour.vercel.app/api/admin/login` in your browser. While it should return a "Method Not Allowed" for a POST route, a 404 confirms the endpoint itself is missing.

### Suggested fix

If you are using **Next.js (App Router)** , ensure your folder structure looks like this: `app/api/admin/login/route.ts`

If you are using **Next.js (Pages Router)** or **Vercel Serverless Functions** , ensure it looks like this: `api/admin/login.ts` (or `.js`)

**Example Route Handler (Next.js App Router):** Ensure the file exists at `/app/api/admin/login/route.ts`:

```TypeScript
// app/api/admin/login/route.ts
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    const body = await request.json();

    // Add your authentication logic here

    return NextResponse.json({ user: { name: "Admin" } }, { status: 200 });
}
```

If the file already exists, ensure you have **pushed your changes** to your git repository and that the Vercel deployment completed successfully without build errors.

### Summary

The server responded with a 404 because the endpoint `/api/admin/login` is not defined in your backend code or was not deployed correctly. Verify that the file exists in your project's `api` directory and that Vercel recognizes it as a function.
