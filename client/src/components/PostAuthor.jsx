import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ReactTimeAgo from "react-time-ago";
import JSTimeAgo from "javascript-time-ago";
import en from "javascript-time-ago/locale/en.json";
import ru from "javascript-time-ago/locale/ru.json";
import axios from "axios";

import defaultAvatar from "../assets/default_avatar.jpg";

JSTimeAgo.addDefaultLocale(en);
JSTimeAgo.addLocale(ru);

const PostAuthor = ({ authorId, createdAt }) => {
  const [author, setAuthor] = useState(null);

  useEffect(() => {
    const getAuthor = async () => {
      try {
        const response = await axios.get(`${process.env.REACT_APP_BASE_URL}/users/${authorId}`);
        setAuthor(response?.data);
      } catch (error) {
        console.log(error);
      }
    };

    if (authorId) {
      getAuthor();
    }
  }, [authorId]);

  const avatarUrl = author?.avatar
    ? `${process.env.REACT_APP_ASSETS_URL}/uploads/users/${author.avatar}`
    : defaultAvatar;

  return (
    <Link to={`/posts/users/${authorId}`} className="post-author">
      <div className="post-author-avatar">
        <img src={`${avatarUrl}`} alt="Post Author Avatar" />
      </div>

      <div className="post-author-details">
        <h5>By: {author?.name}</h5>
        <small>
          <ReactTimeAgo date={new Date(createdAt)} locale="en-US" />
        </small>
      </div>
    </Link>
  );
};

export default PostAuthor;
