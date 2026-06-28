# Project Documentation

## Overview
This project is a full-stack blog application built for the CODTECH internship. It uses Express for server-side rendering and SQLite for lightweight data storage.

## Architecture
- Express server handles routes and views
- SQLite database stores users and posts
- EJS templates render HTML pages
- CSS provides responsive styling

## Main Modules
- Authentication routes for register, login, and logout
- Blog routes for posts, editing, deletion, and search
- Middleware for authentication protection
- Database initialization module for automatic table creation

## Usage
- Register a new account
- Log in to access the dashboard
- Create and manage blog posts
- Search posts from the public listing page

## Deployment Notes
- Run using `npm start`
- The app listens on port 3000 by default
