import React from 'react';
import { Link } from 'react-router-dom';
import { Card, Col, Container, Row } from 'react-bootstrap';
import { PersonPlus } from 'react-bootstrap-icons';

const RecruiterDashboard: React.FC = () => {
  return (
    <Container className="py-4">
      <Row className="mb-4">
        <Col>
          <h1 className="h3">Recruiter dashboard</h1>
          <p className="text-muted mb-0">
            Manage candidates and recruitment workflows from here.
          </p>
        </Col>
      </Row>
      <Row>
        <Col md={8} lg={6}>
          <Card>
            <Card.Body>
              <Card.Title as="h2" className="h5">
                Candidates
              </Card.Title>
              <Card.Text>
                Add a new candidate to the ATS to track their profile and
                selection process.
              </Card.Text>
              <Link
                to="/candidates/new"
                className="btn btn-primary"
                aria-label="Add a new candidate"
                data-testid="dashboard-add-candidate"
              >
                <PersonPlus className="me-2" aria-hidden />
                Add candidate
              </Link>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default RecruiterDashboard;
