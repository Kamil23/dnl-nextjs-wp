import SocialShareButtons from "./share-buttons";

const ShareBtns = ({ url, mediaUrl, title }) => {
  return (
    <div className="max-w-prose mx-auto mt-8 flex flex-wrap gap-2.5 print:hidden">
      <SocialShareButtons url={url} mediaUrl={mediaUrl} title={title} />
    </div>
  );
};

export default ShareBtns;
