import React, { useState, useEffect, useContext } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";

import { UserContext } from "../context/userContext";
import PostAuthor from "../components/PostAuthor";
import Loader from "../components/Loader";
import DeletePost from "./DeletePost";

const PostDetail = () => {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const { currentUser } = useContext(UserContext);

  useEffect(() => {
    const getPost = async () => {
      setIsLoading(true);

      try {
        const response = await axios.get(`${process.env.REACT_APP_BASE_URL}/posts/${id}`);
        setPost(response?.data);
      } catch (error) {
        setError(error);
      }

      setIsLoading(false);
    };

    getPost();
  }, [id]);

  if (isLoading) {
    return <Loader />;
  }

  return (
    <section className="post-detail">
      {error && <p className="error">{error}</p>}

      {post && (
        <div className="container post-detail-container">
          <div className="post-detail-header">
            <PostAuthor authorId={post.creator} createdAt={post.createdAt} />

            {currentUser?.id === post?.creator && (
              <div className="post-detail-buttons">
                <Link to={`/posts/${post?._id}/edit`} className="btn primary sm">
                  Edit
                </Link>

                <DeletePost postId={id} />
              </div>
            )}
          </div>

          <h1>{post.title}</h1>
          <div className="post-detail-thumbnail">
            <img
              src={`${process.env.REACT_APP_ASSETS_URL}/uploads/posts/${post.thumbnail}`}
              alt="Post Thumbnail"
            />
          </div>

          <p dangerouslySetInnerHTML={{ __html: post.description }}></p>
        </div>
      )}
    </section>
  );
};

export default PostDetail;
