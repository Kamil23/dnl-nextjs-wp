import Image from 'next/image'

export default function Avatar({ author }) {
  const isAuthorHaveFullName = author?.node?.firstName && author?.node?.lastName
  const name = isAuthorHaveFullName
    ? `${author.node.firstName} ${author.node.lastName}`
    : author.node.name || null

  return (
    <div className="flex items-center">
      <div className="w-6 h-6 relative mr-2">
        <Image
          src={author.node.avatar.url}
          fill
          sizes="24px"
          className="rounded-full object-cover"
          alt={name}
        />
      </div>
      <div className="text-[14px] font-medium text-gray-900">{name}</div>
    </div>
  )
}
