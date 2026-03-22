import React from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumb, Container } from 'react-bootstrap';
import AddCandidateForm from '../components/AddCandidateForm';

const AddCandidatePage: React.FC = () => {
  return (
    <Container className="py-4">
      <Breadcrumb className="mb-3">
        <Breadcrumb.Item as={Link} to="/">
          Dashboard
        </Breadcrumb.Item>
        <Breadcrumb.Item active>Add candidate</Breadcrumb.Item>
      </Breadcrumb>
      <h1 className="h3 mb-4">Add candidate</h1>
      <AddCandidateForm />
    </Container>
  );
};

export default AddCandidatePage;
