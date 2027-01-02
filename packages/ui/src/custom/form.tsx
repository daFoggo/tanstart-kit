import * as React from "react"

function Form(props: React.ComponentProps<"form">) {
  return <form data-slot="form" {...props} />
}

function SearchForm(props: React.ComponentProps<"form">) {
  return (
    <search data-slot="search-form">
      <Form {...props} />
    </search>
  )
}

export { Form, SearchForm }
